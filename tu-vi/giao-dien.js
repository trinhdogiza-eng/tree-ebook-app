// Giao diện trang Tử vi & số đẹp
import { xemTuoi, chuanHoaSdt, chamSdt, tachBienSo, chamBienSo } from './tinh.js';
import { chamXongDat, goiYXongDat, ngayTet, thongTinNam } from './xong-dat.js';
import { solarToLunar } from './lich-am.js';
import { taiIztro, lapLaSo, GIO } from './la-so.js';
import { luanLaSo } from './la-so-luan.js';
import { veLuoi, veLuan } from './la-so-ve.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'tu-vi-ho-so';

const ngaySinh = $('#ngay-sinh');
const gioiTinh = () => document.querySelector('input[name="gt"]:checked').value;

function tuoiHienTai() {
  const v = ngaySinh.value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const [y, m, d] = v.split('-').map(Number);
  if (y < 1900 || y > 2100) return null;
  return xemTuoi(d, m, y, gioiTinh());
}

// ---------- Tuổi ----------
function veTuoi() {
  const t = tuoiHienTai();
  const box = $('#kq-tuoi');
  if (!t) { box.innerHTML = '<p class="empty">Nhập ngày sinh ở trên để xem tuổi, mệnh, màu hợp và hướng nhà tốt.</p>'; return; }
  const am = `${t.am.day}/${t.am.month}${t.am.leap ? ' (nhuận)' : ''}/${t.am.year}`;
  const huong = (tot) => t.huong.filter((h) => h.tot === tot)
    .map((h) => `<li><b>${h.huong}</b> <span>${h.ten}: ${h.y}</span></li>`).join('');
  box.innerHTML = `
    <div class="card hero">
      <div class="big">${t.canChi}</div>
      <div>Tuổi con ${t.conGiap.toLowerCase()} · sinh ngày ${am} âm lịch</div>
      <div class="muted">Ngày ${t.canNgay}, tháng ${t.canThang}</div>
    </div>
    <div class="card">
      <h3>Mệnh</h3>
      <p><span class="pill h-${t.menh}">${t.menh}</span> <b>${t.napAm}</b> (${t.nghia.toLowerCase()})</p>
      <dl>
        <dt>Màu hợp</dt><dd>${t.mauHop}</dd>
        <dt>Màu nên tránh</dt><dd>${t.mauKy}</dd>
      </dl>
    </div>
    <div class="card">
      <h3>Hợp và xung tuổi</h3>
      <dl>
        <dt>Tam hợp</dt><dd>${t.tamHop.join(', ')}</dd>
        <dt>Lục hợp</dt><dd>${t.lucHop}</dd>
        <dt>Tứ hành xung</dt><dd>${t.tuXung.join(', ')}</dd>
      </dl>
    </div>
    <div class="card">
      <h3>Hướng nhà, hướng bàn làm việc</h3>
      <p>Cung mệnh <b>${t.cung}</b> (${t.hanhCung}), thuộc <b>${t.nhom}</b>.</p>
      <div class="two">
        <div><h4 class="good">Hướng tốt</h4><ul class="dirs">${huong(true)}</ul></div>
        <div><h4 class="bad">Hướng xấu</h4><ul class="dirs">${huong(false)}</ul></div>
      </div>
    </div>`;
}

// ---------- Kết quả chấm số ----------
function veDiem(r, tieuDe, t) {
  const pct = Math.round(r.diem * 10);
  const lop = r.diem >= 8 ? 'good' : r.diem >= 6.5 ? 'ok' : r.diem >= 5 ? 'mid' : 'bad';
  const phan = r.phan.map((p) => `
    <li><span>${p.ten}</span><span class="bar"><i style="width:${Math.round((p.diem / p.toiDa) * 100)}%"></i></span>
    <b>${p.diem.toFixed(1)}/${p.toiDa}</b></li>`).join('');
  const que = (q, nhan) => `<p><span class="pill q-${q.muc}">${q.mucChu}</span> <b>${nhan}: ${q.ten}</b><br><span class="muted">${q.y}</span></p>`;
  const nh = r.nguHanh;
  const nguHanh = nh ? `
    <div class="card">
      <h3>Hợp mệnh ${t.menh}</h3>
      <p>Các chữ số theo ngũ hành: ${Object.entries(nh.dem).filter(([, n]) => n).map(([h, n]) => `${h} ${n}`).join(', ')}.
      Số cuối thuộc hành <b>${nh.cuoi}</b>.</p>
      <p class="muted">Mệnh ${t.menh} hợp nhất với số hành ${nh.tot} (${HANH_SO_CHU[nh.tot]}) và ${t.menh} (${HANH_SO_CHU[t.menh]}); nên tránh nhiều số hành ${nh.ky} (${HANH_SO_CHU[nh.ky]}).</p>
    </div>` : '<p class="hint">Nhập ngày sinh ở trên để xem số này có hợp mệnh của bạn không.</p>';
  const cap = r.capSo;
  return `
    <div class="card hero score ${lop}">
      <div class="muted">${esc(tieuDe)}</div>
      <div class="big">${r.diem.toFixed(1)}<small>/10</small></div>
      <div class="grade">${r.xepLoai}</div>
      <div class="meter"><i style="width:${pct}%"></i></div>
      <button class="share" type="button">Chia sẻ kết quả</button>
    </div>
    <div class="card"><h3>Điểm thành phần</h3><ul class="parts">${phan}</ul></div>
    <div class="card">
      <h3>Quẻ Kinh Dịch</h3>
      ${que(r.que.chinh, 'Quẻ chủ')}
      ${que(r.que.bien, `Quẻ biến (hào ${r.que.haoDong} động)`)}
      <p class="hint">Quẻ chủ nói về hiện tại, quẻ biến nói về xu hướng về sau.</p>
    </div>
    <div class="card">
      <h3>Số nút và âm dương</h3>
      <p>Tổng nút: <b>${r.nut} nút</b> ${r.nut >= 9 ? '(nút cao, được ưa chuộng)' : r.nut >= 7 ? '(khá)' : '(thấp)'}</p>
      <p>${r.chan} số chẵn (âm), ${r.le} số lẻ (dương): ${Math.abs(r.chan - r.le) <= 2 ? 'cân bằng, tốt' : 'lệch về một bên'}.</p>
    </div>
    <div class="card">
      <h3>Cặp số đáng chú ý</h3>
      ${cap.dep.length ? `<ul class="tags good">${cap.dep.map((x) => `<li>${x}</li>`).join('')}</ul>` : '<p class="muted">Không có cặp số đẹp nổi bật.</p>'}
      ${cap.xau.length ? `<ul class="tags bad">${cap.xau.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}
    </div>
    ${nguHanh}`;
}
const HANH_SO_CHU = { Thủy: 'số 1, 6', Hỏa: 'số 2, 7', Mộc: 'số 3, 8', Kim: 'số 4, 9', Thổ: 'số 0, 5' };

function chamSo(loai) {
  const t = tuoiHienTai();
  const box = $(`#kq-${loai}`);
  if (loai === 'sdt') {
    const raw = $('#sdt').value.trim();
    if (!raw) { box.innerHTML = ''; return null; }
    const d = chuanHoaSdt(raw);
    if (!d) { box.innerHTML = '<p class="error">Số điện thoại chưa đúng, cần 8 đến 12 chữ số.</p>'; return null; }
    box.innerHTML = veDiem(chamSdt(d, t?.menh), `Số ${d.replace(/(\d{4})(\d{3})(\d+)/, '$1 $2 $3')}`, t);
  } else {
    const raw = $('#bien').value.trim();
    if (!raw) { box.innerHTML = ''; return null; }
    const b = tachBienSo(raw);
    if (!b) { box.innerHTML = '<p class="error">Chưa đọc được biển số. Nhập dạng 51G-123.45, 30A-1234 hoặc 59-X1 123.45.</p>'; return null; }
    const so = b.so.length === 5 ? `${b.so.slice(0, 3)}.${b.so.slice(3)}` : b.so;
    box.innerHTML = veDiem(chamBienSo(b, t?.menh), `Biển số ${b.tinh}${b.seri}-${so}`, t);
  }
  box.querySelector('.share').addEventListener('click', () => chiaSe(loai));
  return true;
}

// ---------- Xông đất ----------
function namTetToi() {
  const n = new Date();
  const am = solarToLunar(n.getDate(), n.getMonth() + 1, n.getFullYear());
  return am.month === 1 && am.day <= 10 ? am.year : am.year + 1;
}
const lopDiem = (d) => (d >= 7.5 ? 'good' : d >= 6 ? 'ok' : d >= 4.5 ? 'mid' : 'bad');
const dauPhan = (t) => (t === true ? '<b class="good">✓</b>' : t === false ? '<b class="bad">✗</b>' : '<b class="muted">•</b>');

function veXongDat() {
  const t = tuoiHienTai();
  const nam = namTetToi();
  const n = thongTinNam(nam);
  const box = $('#kq-xongdat');
  const tet = ngayTet(nam);
  const bangTet = `
    <div class="card">
      <h3>Ngày giờ đẹp ba ngày Tết</h3>
      <ul class="tet">${tet.map((d) => `
        <li><div><b>Mùng ${d.mung}</b> · ${d.thu} ${d.d}/${d.m}/${d.y} · ngày ${d.canChi}</div>
        <div class="muted">Giờ hoàng đạo: ${d.gio.join(', ')}</div>
        <div class="muted">Xuất hành: Hỷ thần hướng <b>${d.hyThan}</b>, Tài thần hướng <b>${d.taiThan}</b></div></li>`).join('')}
      </ul>
      <p class="hint">Người xông đất nên đến vào giờ hoàng đạo của sáng mùng 1, ở lại chốc lát, vui vẻ và chúc may mắn.</p>
    </div>`;
  if (!t) {
    box.innerHTML = `<div class="card hero"><div class="big">Tết ${n.canChi}</div><div class="muted">Năm ${nam}, mệnh ${n.napAm}</div></div>
      <p class="empty">Nhập ngày sinh của gia chủ ở trên để xem tuổi nào xông đất hợp nhất.</p>${bangTet}`;
    return;
  }
  const ds = goiYXongDat(t.am.year, nam);
  const the = (r) => `<li class="xd ${lopDiem(r.diem)}"><div><b>${r.khach.y}</b> ${r.khach.canChi} <span class="muted">(${r.tuoi} tuổi)</span></div>
    <div class="muted">${r.khach.napAm}${r.tamTai ? ' · phạm tam tai' : ''}</div><div class="d">${r.diem.toFixed(1)}</div></li>`;
  const tot = ds.filter((r) => !r.tamTai).slice(0, 8);
  const tranh = ds.slice(-6).reverse();
  box.innerHTML = `
    <div class="card hero">
      <div class="muted">Gia chủ tuổi ${t.canChi} (${t.napAm})</div>
      <div class="big">Tết ${n.canChi}</div>
      <div class="muted">Năm ${nam}, mệnh ${n.napAm} · mùng 1 là ${tet[0].d}/${tet[0].m}/${tet[0].y}</div>
    </div>
    <div class="card"><h3>Tuổi xông đất hợp nhất</h3><ul class="xds">${tot.map(the).join('')}</ul>
      <p class="hint">Xếp theo điểm hợp với gia chủ (ngũ hành, thiên can, địa chi) và hợp với năm ${n.canChi}. Tuổi phạm tam tai năm nay đã được loại khỏi danh sách này. Bấm vào một tuổi để xem chi tiết.</p></div>
    <div class="card"><h3>Tuổi nên tránh</h3><ul class="xds">${tranh.map(the).join('')}</ul></div>
    ${bangTet}`;
  box.querySelectorAll('.xd').forEach((li) => li.addEventListener('click', () => {
    $('#khach').value = li.querySelector('b').textContent;
    xemKhach();
    $('#form-xongdat').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
}

function xemKhach() {
  const t = tuoiHienTai();
  const box = $('#kq-khach');
  const y = Number($('#khach').value);
  if (!$('#khach').value) { box.innerHTML = ''; return; }
  if (!t) { box.innerHTML = '<p class="error">Nhập ngày sinh của gia chủ ở trên trước.</p>'; return; }
  if (!(y >= 1920 && y <= 2030)) { box.innerHTML = '<p class="error">Năm sinh chưa đúng.</p>'; return; }
  const r = chamXongDat(t.am.year, y, namTetToi());
  const nhom = [...new Set(r.phan.map((p) => p.nhom))];
  box.innerHTML = `
    <div class="card hero score ${lopDiem(r.diem)}">
      <div class="muted">Người sinh năm ${y}, tuổi ${r.khach.canChi} (${r.khach.napAm})</div>
      <div class="big">${r.diem.toFixed(1)}<small>/10</small></div>
      <div class="grade">${r.xepLoai}</div>
      <div class="meter"><i style="width:${Math.round(r.diem * 10)}%"></i></div>
    </div>
    ${nhom.map((g) => `<div class="card"><h3>${g}</h3><ul class="parts xdp">${r.phan.filter((p) => p.nhom === g).map((p) => `
      <li><span>${dauPhan(p.tot)} ${p.ten}<br><small class="muted">${p.y}</small></span><b>${p.diem.toFixed(1)}/${p.toiDa}</b></li>`).join('')}</ul></div>`).join('')}
    ${r.tamTai ? `<p class="error">Tuổi ${r.khach.canChi} phạm tam tai năm ${r.nam.canChi} (trừ 1,5 điểm).</p>` : ''}
    <p class="hint">Người sinh tháng 1, đầu tháng 2 dương lịch (trước Tết) thì tính theo năm trước. Ví dụ sinh 20/1/1990 là tuổi Kỷ Tỵ 1989.</p>`;
}

// ---------- Lá số ----------
let laSoDaMo = false;
async function veLaSo() {
  const box = $('#kq-laso');
  const v = ngaySinh.value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { box.innerHTML = '<p class="empty">Nhập ngày sinh ở trên rồi bấm Lập lá số.</p>'; return; }
  const [y, m, d] = v.split('-').map(Number);
  const gio = Number($('#gio-sinh').value);
  const namXem = Number($('#nam-xem').value) || namTetToi();
  box.innerHTML = '<p class="empty">Đang an sao…</p>';
  try {
    const iztro = await taiIztro();
    const ls = lapLaSo(iztro, { d, m, y, gio, nam: gioiTinh() === 'nam', namXem });
    const L = luanLaSo(ls, xemTuoi(d, m, y, gioiTinh()));
    box.innerHTML = veLuoi(ls, L.tongQuan) + veLuan(ls, L);
  } catch (e) {
    box.innerHTML = `<p class="error">${esc(e.message || e)}</p>`;
  }
}

// ---------- Chia sẻ, lưu, đường dẫn ----------
function duongDan(loai) {
  const u = new URL(location.href.split('?')[0].split('#')[0]);
  if (ngaySinh.value) { u.searchParams.set('ns', ngaySinh.value); u.searchParams.set('gt', gioiTinh()); }
  if (loai === 'sdt' && $('#sdt').value) u.searchParams.set('sdt', chuanHoaSdt($('#sdt').value));
  if (loai === 'bien' && $('#bien').value) u.searchParams.set('bien', $('#bien').value.trim());
  if (loai === 'tuoi') u.searchParams.set('xem', 'tuoi');
  if (loai === 'laso') { u.searchParams.set('xem', 'laso'); u.searchParams.set('gio', $('#gio-sinh').value); }
  return u.toString();
}

async function chiaSe(loai) {
  const url = duongDan(loai);
  const diem = document.querySelector(`#kq-${loai} .big`)?.textContent;
  const text = `Mình được ${diem} điểm phong thủy. Thử chấm số của bạn:`;
  try {
    if (navigator.share) { await navigator.share({ title: 'Tử vi & số đẹp', text, url }); return; }
  } catch { return; }
  await navigator.clipboard?.writeText(url).catch(() => {});
  const btn = document.querySelector(`#kq-${loai} .share`);
  if (btn) { btn.textContent = 'Đã chép đường dẫn'; setTimeout(() => { btn.textContent = 'Chia sẻ kết quả'; }, 2000); }
}

function luu() {
  try { localStorage.setItem(KEY, JSON.stringify({ ns: ngaySinh.value, gt: gioiTinh(), gio: $('#gio-sinh').value })); } catch { /* chế độ riêng tư */ }
}

function moTab(ten) {
  if (ten === 'laso' && !laSoDaMo) { laSoDaMo = true; veLaSo(); }
  document.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === ten)));
  document.querySelectorAll('.panel').forEach((p) => { p.hidden = p.id !== `tab-${ten}`; });
  document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('on', b.dataset.go === ten));
}

// Vòng 12 địa chi và bát quái ở đầu trang
function veVong() {
  const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const QUAI = ['☰', '☴', '☵', '☶', '☷', '☳', '☲', '☱'];
  const R = 150;
  const diem = (r, g) => [R + r * Math.sin(g), R - r * Math.cos(g)];
  let chi = '', vach = '', quai = '';
  CHI.forEach((c, i) => {
    const g = (i * 30) * Math.PI / 180;
    const [x, y] = diem(124, g);
    chi += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" transform="rotate(${i * 30} ${x.toFixed(1)} ${y.toFixed(1)})">${c}</text>`;
    const [x1, y1] = diem(108, g + Math.PI / 12); const [x2, y2] = diem(142, g + Math.PI / 12);
    vach += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  });
  QUAI.forEach((q, i) => {
    const [x, y] = diem(84, i * Math.PI / 4);
    quai += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}">${q}</text>`;
  });
  $('#vong').innerHTML = `<svg viewBox="0 0 300 300" role="presentation">
    <g class="v-ngoai"><circle cx="150" cy="150" r="146"/><circle cx="150" cy="150" r="108"/>${vach}<g class="v-chi">${chi}</g></g>
    <g class="v-trong"><circle cx="150" cy="150" r="100" class="v-mo"/><g class="v-quai">${quai}</g></g>
    <circle cx="150" cy="150" r="60" class="v-nen"/>
    <g class="v-am-duong" transform="translate(150 150)">
      <circle r="44" class="v-trang"/>
      <path d="M0-44a44 44 0 0 1 0 88a22 22 0 0 1 0-44a22 22 0 0 0 0-44z" class="v-den"/>
      <circle cy="-22" r="7" class="v-den"/><circle cy="22" r="7" class="v-trang"/>
    </g>
  </svg>`;
}

function capNhatTatCa() {
  if (laSoDaMo) veLaSo();
  veTuoi();
  veXongDat();
  xemKhach();
  chamSo('sdt');
  chamSo('bien');
}

// ---------- Khởi động ----------
const q = new URLSearchParams(location.search);
let hoSo = {};
try { hoSo = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* bỏ qua */ }
ngaySinh.value = q.get('ns') || hoSo.ns || '';
const gt = q.get('gt') || hoSo.gt;
if (gt === 'nu' || gt === 'nam') document.querySelector(`input[name="gt"][value="${gt}"]`).checked = true;
$('#gio-sinh').innerHTML = GIO.map((g, i) => `<option value="${i}">Giờ ${g}</option>`).join('');
$('#gio-sinh').value = q.get('gio') || hoSo.gio || '0';
$('#nam-xem').value = namTetToi();
if (q.get('sdt')) $('#sdt').value = q.get('sdt');
if (q.get('bien')) $('#bien').value = q.get('bien');

document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => moTab(b.dataset.tab)));
ngaySinh.addEventListener('change', () => { luu(); capNhatTatCa(); });
document.querySelectorAll('input[name="gt"]').forEach((r) => r.addEventListener('change', () => { luu(); capNhatTatCa(); }));
$('#form-sdt').addEventListener('submit', (e) => { e.preventDefault(); $('#sdt').blur(); chamSo('sdt'); });
$('#form-xongdat').addEventListener('submit', (e) => { e.preventDefault(); $('#khach').blur(); xemKhach(); });
$('#form-laso').addEventListener('submit', (e) => { e.preventDefault(); luu(); laSoDaMo = true; veLaSo(); });
$('#form-bien').addEventListener('submit', (e) => { e.preventDefault(); $('#bien').blur(); chamSo('bien'); });

document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
  moTab(b.dataset.go);
  const dich = ngaySinh.value ? document.querySelector('.tabs') : document.querySelector('.profile');
  dich.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (!ngaySinh.value) setTimeout(() => ngaySinh.focus({ preventScroll: true }), 400);
}));
veVong();

capNhatTatCa();
moTab(q.get('sdt') ? 'sdt' : q.get('bien') ? 'bien' : ['xongdat', 'tuoi', 'laso'].includes(q.get('xem')) ? q.get('xem') : 'tuoi');
