// Khung màn hình và các mảnh giao diện dùng lại.
const app = document.getElementById('app');
export const $ = (s, g = app) => g.querySelector(s);
export const $$ = (s, g = app) => [...g.querySelectorAll(s)];
export const an = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let phim = null; // bàn phím máy tính, chỉ dùng lúc làm bài
export const datPhim = (f) => { phim = f; };
addEventListener('keydown', (e) => phim?.(e));

/* Giọng đọc: mỗi lúc chỉ phát một tệp */
let loa = null;
export function dungTieng() { loa?.pause(); loa = null; }
export function phat(tep, cham, nut, khiLoi) {
  dungTieng();
  const a = new Audio(`am-thanh/${tep}.mp3`); loa = a;
  a.preservesPitch = true; a.playbackRate = cham ? 0.72 : 0.88; // bé lớp 2 cần nghe chậm hơn giọng đọc gốc
  const tat = () => nut.classList.remove('dang');
  nut.classList.add('dang');
  a.addEventListener('ended', tat); a.addEventListener('pause', tat);
  a.addEventListener('error', () => { tat(); khiLoi(); });
  a.play().catch(tat); // trình duyệt chặn tự phát: bé bấm nút loa để nghe
}

export function hien(html, lop = '') { dungTieng(); app.className = lop; app.innerHTML = html; scrollTo(0, 0); }
export const dau = (ve, ten, them = '') => `<header class="dau"><a class="lui" href="${ve}" aria-label="Quay lại"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a><h1>${ten}</h1>${them}</header>`;

const HOA = '<svg viewBox="0 0 40 40" aria-hidden="true"><g class="canh"><circle cx="20" cy="9" r="7.5"/><circle cx="30.5" cy="16.6" r="7.5"/><circle cx="26.5" cy="29" r="7.5"/><circle cx="13.5" cy="29" r="7.5"/><circle cx="9.5" cy="16.6" r="7.5"/></g><circle class="nhuy" cx="20" cy="20" r="6"/></svg>';
export const bongHoa = (n, lop = '') => `<span class="hoas ${lop}" role="img" aria-label="${n} trên 3 bông hoa">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'no' : ''}">${HOA}</i>`).join('')}</span>`;
export const LOA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9Z"/><path class="song" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
export const dongDs = (href, o, ten, phu, duoi = '') => `<li><a href="${href}"><span class="o">${o}</span><span class="chu"><b>${ten}</b><small>${phu}</small></span>${duoi}</a></li>`;
