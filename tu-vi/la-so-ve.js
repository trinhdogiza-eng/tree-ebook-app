// Vẽ lá số 12 cung và bản luận giải
const VI_TRI = { 'Tỵ': [1, 1], 'Ngọ': [1, 2], 'Mùi': [1, 3], 'Thân': [1, 4], 'Thìn': [2, 1], 'Dậu': [2, 4], 'Mão': [3, 1], 'Tuất': [3, 4], 'Dần': [4, 1], 'Sửu': [4, 2], 'Tý': [4, 3], 'Hợi': [4, 4] };
const LOP_HOA = { 'Lộc': 'loc', 'Quyền': 'quyen', 'Khoa': 'khoa', 'Kỵ': 'ky' };
const LOP_HANH = { Kim: 'kim', Mộc: 'moc', Thủy: 'thuy', Hỏa: 'hoa', Thổ: 'tho' };
const LOP_XL = { 'Rất tốt': 'good', 'Tốt': 'ok', 'Trung bình': 'mid', 'Cần lưu ý': 'bad' };

const sao = (s) => `<span class="ls-p${s.sat ? ' sat' : s.tot ? '' : ' xau'}">${s.ten}${s.sang ? `<i>${s.sang}</i>` : ''}${s.hoa ? `<em class="${LOP_HOA[s.hoa]}">${s.hoa}</em>` : ''}</span>`;

function oCung(c, ls) {
  const [r, col] = VI_TRI[c.chi];
  const nx = ls.namXem;
  const the = [];
  if (c === nx.daiVan) the.push('<b class="ls-tag dv">Đại vận</b>');
  if (c === nx.thaiTue) the.push(`<b class="ls-tag ln">Lưu niên ${nx.nam}</b>`);
  if (c === nx.tieuHan) the.push(`<b class="ls-tag th">Tiểu hạn ${nx.nam}</b>`);
  const tot = c.phu.filter((s) => s.tot), xau = c.phu.filter((s) => !s.tot);
  return `<div class="ls-o${c.ten === 'Mệnh' ? ' menh' : ''}${c === nx.daiVan ? ' cur' : ''}" style="grid-row:${r};grid-column:${col}">
    <div class="ls-hd"><span>${c.can} ${c.chi}</span><b>${c.ten.toUpperCase()}${c.than ? ' <small>(THÂN)</small>' : ''}</b><span class="ls-dv">${c.dv[0]}</span></div>
    ${the.length ? `<div class="ls-tags">${the.join('')}</div>` : ''}
    <div class="ls-chinh">${c.chinh.length ? c.chinh.map((s) => `<div class="h-${LOP_HANH[s.hanh]}">${s.ten.toUpperCase()}${s.sang ? `<i>${s.sang}</i>` : ''}${s.hoa ? `<em class="${LOP_HOA[s.hoa]}">${s.hoa}</em>` : ''}</div>`).join('') : '<div class="ls-vcd">Vô chính diệu</div>'}</div>
    <div class="ls-phu"><div>${tot.map(sao).join('')}</div><div>${xau.map(sao).join('')}</div></div>
    <div class="ls-ft"><span>${c.ts}</span><span>${c.bs}</span><span>${c.tt}</span></div>
    ${c.tuan || c.triet ? `<div class="ls-tt">${c.tuan ? '<b>Tuần</b>' : ''}${c.triet ? '<b>Triệt</b>' : ''}</div>` : ''}
  </div>`;
}

export function veLuoi(ls, tq) {
  const t = ls.thongTin;
  return `<div class="ls-wrap"><div class="ls-grid">
    ${ls.cung.map((c) => oCung(c, ls)).join('')}
    <div class="ls-giua">
      <h3>LÁ SỐ TỬ VI</h3>
      <table>
        <tr><td>Dương lịch</td><td><b>${t.duong}</b></td></tr>
        <tr><td>Âm lịch</td><td><b>${t.am.replace('Âm lịch ', '')}</b></td></tr>
        <tr><td>Giờ sinh</td><td>${t.gio}</td></tr>
        <tr><td>Tứ trụ</td><td>${t.tuTru.join(' · ')}</td></tr>
        <tr><td>Âm dương</td><td>${t.amDuong}</td></tr>
        <tr><td>Bản mệnh</td><td><b>${tq.mc.napAm}</b></td></tr>
        <tr><td>Cục</td><td><b>${t.cuc}</b></td></tr>
        <tr><td>Mệnh chủ</td><td>${t.menhChu}</td></tr>
        <tr><td>Thân chủ</td><td>${t.thanChu}</td></tr>
      </table>
      <p class="ls-legend">M miếu · V vượng · Đ đắc · L lợi · B bình · H hãm<br>
      <em class="loc">Lộc</em> <em class="quyen">Quyền</em> <em class="khoa">Khoa</em> <em class="ky">Kỵ</em> · số góc phải: tuổi bắt đầu đại vận</p>
      <p class="ls-ky">Tử Vi Lý Số · Đỗ Trình · app.dvt-treebook.com/tu-vi</p>
    </div>
  </div></div>`;
}

const pill = (xl) => `<span class="pill q-${{ 'Rất tốt': 2, 'Tốt': 2, 'Trung bình': 1, 'Cần lưu ý': 0 }[xl]}">${xl}</span>`;

export function veLuan(ls, L) {
  const tq = L.tongQuan;
  const nam = L.nam;
  const k = L.khuyen;
  return `
    <div class="card ls-sec">
      <h3>Tổng quan</h3>
      <p>Mệnh an tại <b>${ls.menh.chi}</b>, ${tq.than.split(':')[0].toLowerCase()}. Bản mệnh <b>${tq.mc.napAm}</b> (${tq.mc.nghia.toLowerCase()}), ${ls.thongTin.cuc}.</p>
      <p>${tq.mc.y}</p>
      <p>${tq.than}</p>
      <p>Cung mạnh nhất: <b>${tq.manh.join(', ')}</b>. Cung cần giữ gìn: <b>${tq.yeu.join(', ')}</b>.</p>
    </div>
    ${tq.cc.length ? `<div class="card ls-sec"><h3>Cách cục</h3><ul class="ls-cc">${tq.cc.map((c) => `<li class="${c.tot === true ? 'good' : c.tot === false ? 'bad' : ''}"><b>${c.ten}</b>: ${c.y}</li>`).join('')}</ul></div>` : ''}
    <div class="card ls-sec">
      <h3>Tứ trụ (sơ bộ)</h3>
      <p>${tq.tt.tru.join(' · ')}. Nhật chủ hành <b>${tq.tt.nhat}</b>, ${tq.tt.vuong ? 'thân vượng' : 'thân nhược'}.</p>
      <p>Ngũ hành trong tứ trụ: ${Object.entries(tq.tt.dem).map(([h, n]) => `${h} ${n}`).join(', ')}${tq.tt.thieu.length ? `; thiếu ${tq.tt.thieu.join(', ')}` : ''}.</p>
      <p>Hành nên bổ sung: <b>${tq.tt.hy.join(', ')}</b>.</p>
    </div>
    <div class="card ls-sec">
      <h3>Luận 12 cung</h3>
      ${L.cung12.map((x) => `<details class="ls-cung"${x.cung.ten === 'Mệnh' ? ' open' : ''}>
        <summary><b>${x.cung.ten}</b> <span class="muted">${x.cung.can} ${x.cung.chi}</span> ${pill(x.xepLoai)}</summary>
        <ul>${x.cau.map((c) => `<li>${c}</li>`).join('')}</ul></details>`).join('')}
    </div>
    <div class="card ls-sec">
      <h3>Đại vận 10 năm</h3>
      <ul class="ls-dvl">${L.daiVan.map((d) => `<li class="${d.hienTai ? 'cur' : ''}">
        <div><b>${d.tuoi} tuổi</b> <span class="muted">(${d.nam})</span> · ${d.cung} ${pill(d.xepLoai)}${d.hienTai ? ' <b class="ls-tag dv">Hiện tại</b>' : ''}</div>
        <div class="muted">${d.sao}</div><div>${d.y}</div></li>`).join('')}</ul>
    </div>
    <div class="card ls-sec">
      <h3>Năm ${nam.nam} ${nam.canChi} (${nam.tuoi} tuổi)</h3>
      <ul class="ls-nam">${nam.dong.map((d) => `<li><b>${d.muc}</b> <span class="muted">· ${d.cung}</span><br>${d.y}</li>`).join('')}</ul>
    </div>
    <div class="card ls-sec">
      <h3>Lời khuyên</h3>
      <dl>
        <dt>Hướng tốt</dt><dd>${k.huongTot.join(', ')}</dd>
        <dt>Hướng tránh</dt><dd>${k.huongXau.join(', ')}</dd>
        <dt>Màu hợp</dt><dd>${k.mau}</dd>
        <dt>Màu tránh</dt><dd>${k.mauKy}</dd>
        <dt>Hành bổ sung</dt><dd>${k.hyDung.join(', ')} (theo tứ trụ)</dd>
        <dt>Tuổi hợp</dt><dd>${k.tuoiHop}</dd>
        <dt>Tuổi kỵ</dt><dd>${k.tuoiKy}</dd>
        <dt>Nghề hợp</dt><dd>${k.nghe}</dd>
      </dl>
    </div>
    <p class="hint">An sao bằng thư viện iztro (MIT), chỉnh theo cách an Hỏa Tinh, Linh Tinh, Tuần, Triệt, Mệnh chủ của sách Tử vi Việt Nam. Độ sáng sao theo bảng của iztro, có thể khác một vài sách Việt. Lời luận tổng hợp theo cách luận phổ thông, mang tính tham khảo, giải trí.</p>`;
}
