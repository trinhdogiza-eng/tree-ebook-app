// Hình vẽ SVG cho câu hỏi: tia số, đặt tính, đồng hồ, lịch, cân, hình học.
const svg = (w, h, nhan, than, lop = '') => `<svg class="hv ${lop}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${nhan}">${than}</svg>`;
const chu = (x, y, s, them = '') => `<text x="${x}" y="${y}" text-anchor="middle" ${them}>${s}</text>`;

export function datTinh(a, dau, b) {
  return `<div class="dat-tinh" role="img" aria-label="${a} ${dau} ${b}"><span class="dau">${dau}</span><span>${a}</span><span>${b}</span></div>`;
}

export function tiaSo(dau, buoc, n, an) {
  const x = (i) => 24 + i * (312 / (n - 1));
  let s = '<path class="net" d="M8 26H352M344 20l9 6-9 6"/>';
  for (let i = 0; i < n; i++) {
    s += `<path class="net" d="M${x(i)} 19v14"/>`;
    s += i === an ? `<rect class="o-hoi" x="${x(i) - 15}" y="38" width="30" height="26" rx="6"/>${chu(x(i), 57, '?', 'class="do"')}` : chu(x(i), 57, dau + i * buoc);
  }
  return svg(364, 72, `Tia số bắt đầu từ ${dau}, mỗi vạch cách nhau ${buoc} đơn vị, một số bị che`, s, 'rong');
}

export function dongHo(gio, phut, nho = false) {
  let s = '<circle class="mat" cx="80" cy="80" r="74"/>';
  for (let i = 0; i < 60; i++) {
    const g = (i * Math.PI) / 30; const d = i % 5 ? 69 : 65;
    s += `<path class="${i % 5 ? 'vach' : 'net'}" d="M${(80 + d * Math.sin(g)).toFixed(1)} ${(80 - d * Math.cos(g)).toFixed(1)}L${(80 + 72 * Math.sin(g)).toFixed(1)} ${(80 - 72 * Math.cos(g)).toFixed(1)}"/>`;
  }
  for (let i = 1; i <= 12; i++) { const g = (i * Math.PI) / 6; s += chu((80 + 54 * Math.sin(g)).toFixed(1), (85.5 - 54 * Math.cos(g)).toFixed(1), i, 'class="so-dh"'); }
  const gGio = ((gio % 12) + phut / 60) * 30;
  s += `<path class="kim-gio" d="M80 86V48" transform="rotate(${gGio} 80 80)"/><path class="kim-phut" d="M80 90V22" transform="rotate(${phut * 6} 80 80)"/><circle class="chot" cx="80" cy="80" r="5"/>`;
  return svg(160, 160, nho ? 'Mặt đồng hồ' : 'Đồng hồ có kim ngắn chỉ giờ, kim dài chỉ phút', s, 'dong-ho');
}

export function lich(thang, nam) {
  const soNgay = new Date(Date.UTC(nam, thang, 0)).getUTCDate();
  const lui = (new Date(Date.UTC(nam, thang - 1, 1)).getUTCDay() + 6) % 7; // tuần bắt đầu từ thứ Hai
  let o = '<td></td>'.repeat(lui); let hang = '';
  for (let d = 1; d <= soNgay; d++) {
    o += `<td>${d}</td>`;
    if ((lui + d) % 7 === 0 || d === soNgay) { hang += `<tr>${o}</tr>`; o = ''; }
  }
  return `<table class="lich"><caption>Tháng ${thang}</caption><thead><tr>${['Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'CN'].map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${hang}</tbody></table>`;
}

// Cân thăng bằng: bên trái là vật, bên phải là các quả cân
export function canThang(vat, qua) {
  let s = '<path class="net day" d="M130 34V112M96 116h68M42 40H218"/><path class="net" d="M42 40 18 82h48ZM218 40l-36 42h72Z"/><path class="dia" d="M12 82h60q-6 14-30 14t-30-14ZM174 82h88q-8 14-44 14t-44-14Z"/><circle class="chot" cx="130" cy="36" r="6"/>';
  s += `<rect class="bao" x="22" y="50" width="40" height="32" rx="8"/>${chu(42, 71, vat, 'class="nho"')}`;
  const r = 36; const x0 = 218 - ((qua.length - 1) * r) / 2;
  qua.forEach((q, i) => { const x = x0 + i * r; s += `<path class="qua" d="M${x - 5} 56v-5h10v5h6l4 26h-30l4-26Z"/>${chu(x, 76, q, 'class="nho trang"')}`; });
  return svg(272, 124, `Cân thăng bằng: một bên là ${vat}, bên kia là quả cân ${qua.join(' kg và ')} kg`, s, 'rong');
}

const diem = ([x, y, ten, lx = 0, ly = -10]) => `<circle class="diem" cx="${x}" cy="${y}" r="4"/>${ten ? chu(x + lx, y + ly, ten) : ''}`;
export const duong = {
  doan: () => svg(260, 80, 'Đoạn thẳng AB: nét thẳng có hai đầu là điểm A và điểm B', `<path class="net dam" d="M40 46H220"/>${diem([40, 46, 'A'])}${diem([220, 46, 'B'])}`),
  thang: () => svg(260, 80, 'Nét thẳng đi qua điểm A và điểm B, kéo dài về hai phía', `<path class="net dam" d="M4 46H256"/>${diem([80, 46, 'A'])}${diem([180, 46, 'B'])}`),
  cong: () => svg(260, 80, 'Một nét cong', '<path class="net dam" d="M20 56C60-10 110 0 130 40s80 40 110-14"/>'),
  gapKhuc: () => svg(260, 90, 'Các đoạn thẳng nối tiếp nhau, gấp khúc', `<path class="net dam" d="M24 70 90 26l70 44 76-40"/>${[[24, 70, 'A'], [90, 26, 'B'], [160, 70, 'C'], [236, 30, 'D']].map(diem).join('')}`),
};

// Ba điểm đầu thẳng hàng, điểm thứ tư nằm ngoài
export function thangHang(ten) {
  return svg(260, 110, `Bốn điểm ${ten.join(', ')}`, `<path class="vach" d="M20 74H240"/>${diem([40, 74, ten[0]])}${diem([120, 74, ten[1]])}${diem([210, 74, ten[2]])}${diem([165, 30, ten[3], 16, 5])}`);
}

export function gapKhucDai(ten, dai) {
  const p = [[24, 84], [96, 28], [180, 84], [262, 34]].slice(0, dai.length + 1);
  let s = `<path class="net dam" d="M${p.map((x) => x.join(' ')).join('L')}"/>`;
  p.forEach(([x, y], i) => { s += diem([x, y, ten[i], 0, y > 50 ? 20 : -10]); });
  dai.forEach((d, i) => { const [a, b] = [p[i], p[i + 1]]; const [dx, dy] = [[-22, -5], [24, -5], [26, 18]][i]; s += chu((a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + dy, `${d} cm`, 'class="nho"'); });
  return svg(290, 112, `Đường gấp khúc ${ten.slice(0, dai.length + 1).join('')} có các đoạn dài ${dai.join(' cm, ')} cm`, s, 'rong');
}

export function thuoc(n) {
  const x = (i) => 20 + i * 24;
  let s = `<path class="net dam do-net" d="M${x(0)} 22H${x(n)}"/><circle class="diem" cx="${x(0)}" cy="22" r="4"/><circle class="diem" cx="${x(n)}" cy="22" r="4"/><rect class="thuoc" x="8" y="34" width="${24 * 12 + 24}" height="42" rx="4"/>`;
  for (let i = 0; i <= 12; i++) s += `<path class="net" d="M${x(i)} 34v12"/>${chu(x(i), 64, i, 'class="nho"')}`;
  return svg(328, 82, 'Một đoạn thẳng đặt trên thước kẻ, một đầu ở vạch 0', s, 'rong');
}

const DANG = {
  vuong: 'M22 22H78V78H22Z', chuNhat: 'M10 28H90V72H10Z', cheo: 'M14 76 30 22 88 34 74 80Z', thang: 'M12 76 32 26H70L90 76Z',
  tamGiac: 'M50 16 90 80H10Z', tamGiac2: 'M14 20 88 48 26 82Z', nguGiac: 'M50 12 90 42 74 84H26L10 42Z',
};
export const TU_GIAC = ['vuong', 'chuNhat', 'cheo', 'thang'];
export const KHONG_TU_GIAC = ['tamGiac', 'tamGiac2', 'nguGiac', 'tron'];
export const hinhPhang = (k) => svg(100, 96, 'Hình', k === 'tron' ? '<circle class="to" cx="50" cy="48" r="36"/>' : `<path class="to" d="${DANG[k]}"/>`, 'hinh');

export const demHinh = {
  doi: () => svg(240, 110, 'Hình chữ nhật được chia đôi bằng một đoạn thẳng', '<path class="to" d="M30 16H210V94H30Z"/><path class="net dam" d="M120 16V94"/>'),
  tamGiacCat: () => svg(240, 120, 'Hình tam giác có một đoạn thẳng nối hai cạnh, song song với đáy', '<path class="to" d="M120 10 210 110H30Z"/><path class="net dam" d="M75 60H165"/>'),
  cheo: () => svg(240, 110, 'Hình chữ nhật có một đoạn thẳng nối hai góc đối diện', '<path class="to" d="M30 16H210V94H30Z"/><path class="net dam" d="M30 94 210 16"/>'),
};
