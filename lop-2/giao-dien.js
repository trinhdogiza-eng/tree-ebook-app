// Trang ôn tập lớp 2: trang đầu, danh sách mảng, báo cáo và chuyển màn hình.
// Mỗi màn hình có địa chỉ riêng sau dấu # nên nút quay lại của điện thoại dùng được.
import * as BC from './bao-cao.js';
import { $, an, bongHoa, dau, dongDs, hien, datPhim } from './khung.js';
import { lamBai, NGUON } from './lam-bai.js';
import { ngheViet, vietDoan } from './viet.js';

const kho = { dl: BC.doc(), luu: () => BC.ghi(kho.dl) };

function trangDau() {
  const { dl } = kho; const yeu = BC.canOn(dl)[0];
  const vo = (mon) => {
    const cd = NGUON[mon].CHU_DE; const tong = cd.reduce((x, c) => x + (dl.hoa[`${mon}-${c.id}`] || 0), 0);
    return `<a class="vo ${mon}" href="#/${mon}"><span class="nhan"><b>${BC.MON[mon].ten}</b><small>Lớp 2 · Học kỳ 1</small></span><span class="gay" aria-hidden="true"></span><span class="chan">${tong ? `${tong}/${cd.length * 3} bông hoa` : `${cd.length} mảng để luyện`}</span></a>`;
  };
  hien(`<div class="trang-dau"><h1>Ôn học kỳ 1 cùng em</h1>
    <label class="ten">Em tên là <input id="ten" maxlength="30" autocomplete="off" placeholder="viết tên vào đây"></label>
    <div class="hai-vo">${vo('toan')}${vo('tv')}</div>
    ${yeu ? `<a class="nhac" href="#/${yeu.mon}/${yeu.id}"><span>Hôm nay em ôn thêm nhé</span><b>${yeu.ten}</b></a>` : ''}
    <a class="bao" href="#/bao-cao">Báo cáo cho bố mẹ</a>
    <p class="cuoi">Bám theo chương trình học kỳ 1 lớp 2, câu hỏi do Tree Ebook tự soạn. Kết quả chỉ lưu trên máy này.</p></div>`);
  const o = $('#ten'); o.value = dl.ten;
  o.addEventListener('input', () => { dl.ten = o.value.trim(); kho.luu(); });
}

function trangMon(mon) {
  const { dl } = kho; const diem = dl.diem[mon];
  hien(`${dau('#/', BC.MON[mon].ten)}
    <a class="de" href="#/${mon}/de"><span><b>Làm đề tổng hợp</b><small>10 câu, làm xong mới chấm điểm</small></span>${diem.length ? `<span class="cao">Cao nhất<b>${Math.max(...diem)}</b></span>` : ''}</a>
    <h2>Luyện từng mảng</h2>
    <ul class="ds">${NGUON[mon].CHU_DE.map((c) => dongDs(c.rieng || `#/${mon}/${c.id}`, c.o, c.ten, c.phu, bongHoa(dl.hoa[`${mon}-${c.id}`] || 0))).join('')}</ul>`, mon);
}

function baoCao() {
  const { dl } = kho; const yeu = BC.canOn(dl); const mon = BC.tongHop(dl); const nghe = Object.values(dl.nghe);
  const co = nghe.length > 0 || mon.some((m) => m.mang.some((x) => x.n));
  const ket = !co ? '<p>Bé chưa làm bài nào. Khi bé làm bài, kết quả từng mảng sẽ hiện ở đây.</p>'
    : yeu.length ? `<p>Bé nên ôn thêm ${yeu.length} mảng, yếu nhất đứng trước:</p><ol>${yeu.map((x) => `<li><a href="#/${x.mon}/${x.id}">${x.ten}</a> (${x.tenMon}): đúng ${x.dung}/${x.n} câu</li>`).join('')}</ol>`
      : '<p>Chưa thấy mảng nào yếu trong các câu bé đã làm.</p>';
  const mang = (x) => `<li class="${x.muc}"><div><b>${x.ten}</b><span>${BC.TEN_MUC[x.muc]}${x.n ? ` · ${x.dung}/${x.n}` : ''}</span></div><i><u style="width:${x.pt}%"></u></i>${x.sai.length ? `<details><summary>Câu sai gần đây</summary>${x.sai.map((s) => `<p>${an(s.q)}<br>Bé trả lời: ${an(s.tl)}. Đáp án: <b>${an(s.a)}</b></p>`).join('')}</details>` : ''}</li>`;
  hien(`${dau('#/', 'Báo cáo cho bố mẹ')}<div class="bc">
    <section class="ket"><h2></h2>${ket}${co ? '<button type="button" class="chinh" id="gui">Gửi báo cáo</button><div class="da-gui" role="status"></div>' : ''}</section>
    ${mon.map((m) => `<section class="${m.mon}"><h2>${m.ten}</h2>${m.diem.length ? `<p>Điểm đề tổng hợp gần đây: <b>${m.diem.slice(-5).join(', ')}</b></p>` : ''}<ul class="thanh">${m.mang.map(mang).join('')}</ul></section>`).join('')}
    <section class="tv"><h2>Nghe viết chính tả</h2>${nghe.length ? `<ul>${nghe.map((x) => `<li><b>${x.ten}</b>: sai ${x.sai.length}/${x.tong} chữ${x.sai.length ? `. Chữ sai: ${x.sai.join(', ')}` : ''}</li>`).join('')}</ul>` : '<p>Bé chưa làm bài nào.</p>'}</section>
    <p class="cuoi">Mỗi mảng tính theo 20 câu gần nhất: từ 80% là nắm vững, 60 đến 79% cần luyện thêm, dưới 60% còn yếu. Kết quả nằm trên máy bé dùng, bố mẹ ở máy khác thì bấm “Gửi báo cáo” để nhận.</p>
    ${co ? '<button type="button" class="xoa" id="xoa">Xoá kết quả để làm lại từ đầu</button>' : ''}</div>`);
  $('.ket h2').textContent = dl.ten ? `Kết quả của ${dl.ten}` : 'Kết quả của bé';
  $('#gui')?.addEventListener('click', async () => {
    const text = BC.vanBan(dl); const p = $('.da-gui');
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); p.textContent = 'Đã chép báo cáo. Bố mẹ dán vào Zalo hoặc tin nhắn để gửi.'; } catch { p.innerHTML = '<textarea readonly rows="10" aria-label="Nội dung báo cáo"></textarea>'; const t = $('textarea'); t.value = text; t.select(); }
  });
  $('#xoa')?.addEventListener('click', ({ currentTarget: n }) => {
    if (!n.dataset.chac) { n.dataset.chac = '1'; n.textContent = 'Bấm lần nữa để xoá hết kết quả'; return; }
    BC.xoa(); kho.dl = BC.doc(); baoCao();
  });
}

function mo() {
  datPhim(null);
  const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
  if (a === 'bao-cao') baoCao();
  else if (a === 'nghe-viet') ngheViet(kho, b);
  else if (a === 'viet-doan') vietDoan(kho, b);
  else if (!NGUON[a]) trangDau();
  else if (b === 'de' || NGUON[a].CHU_DE.some((c) => c.id === b && !c.rieng)) lamBai(kho, a, b);
  else trangMon(a);
}
addEventListener('hashchange', mo);
mo();
