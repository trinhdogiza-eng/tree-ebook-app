// Bài tử vi 12 con giáp hằng ngày lên Page Facebook: ảnh tổng hợp 12 tuổi + nội dung chữ.
// Tính từ js/tu-vi.js (cùng kết quả với mục Tử vi trong app). Đăng trước 1 ngày: từ 13:00 giờ Việt Nam
// đăng bài cho ngày hôm sau (13:00 ngày 16/12 → bài ngày 17/12), để bài luôn lên trước 17h dù GitHub chạy trễ.
// Ngày đã đăng được ghi vào facebook/tu-vi/da-dang.txt (bot lưu lại lên main).
//
//   node facebook/tu-vi-hang-ngay.mjs --kiem-tra      in "can=1" nếu đến giờ đăng bài ngày mai (không cần trình duyệt)
//   node facebook/tu-vi-hang-ngay.mjs --thu           tạo ảnh + chữ vào facebook/tu-vi/thu/, không đăng
//   node facebook/tu-vi-hang-ngay.mjs [--ngay 2026-12-17]   đăng thật (cần FB_PAGE_ID, FB_PAGE_TOKEN)
// Tắt: đặt biến TUVI_HANG_NGAY=tat (Settings → Secrets and variables → Actions → Variables).

import { readFile, writeFile, appendFile, mkdir } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { dailyPostText } from '../js/tu-vi.js';

const THU_MUC = dirname(fileURLToPath(import.meta.url));
const ROOT = join(THU_MUC, '..');
const TU_VI = join(THU_MUC, 'tu-vi');
const DA_DANG = join(TU_VI, 'da-dang.txt');
const GRAPH = `https://graph.facebook.com/${process.env.FB_GRAPH_VERSION || 'v27.0'}`;
const GIO_DANG = [13, 0]; // giờ, phút Việt Nam: đăng bài cho ngày hôm sau
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };

// Ngày giờ Việt Nam (UTC+7) bất kể máy chạy ở đâu
export function ngayVN(now = new Date()) {
  const t = new Date(now.getTime() + 7 * 3600 * 1000);
  return { d: t.getUTCDate(), m: t.getUTCMonth() + 1, y: t.getUTCFullYear(), h: t.getUTCHours(), phut: t.getUTCMinutes() };
}
// Ngày cần đăng: ngày mai theo giờ Việt Nam
export const ngayDang = (now = new Date()) => ngayVN(new Date(now.getTime() + 24 * 3600 * 1000));
const khoa = ({ d, m, y }) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const daDang = () => (existsSync(DA_DANG) ? readFileSync(DA_DANG, 'utf8').split('\n').map((s) => s.trim()) : []);

export function canDang(now = new Date()) {
  if ((process.env.TUVI_HANG_NGAY || '').trim() === 'tat') return false;
  const n = ngayVN(now);
  const denGio = n.h * 60 + n.phut >= GIO_DANG[0] * 60 + GIO_DANG[1];
  return denGio && !daDang().includes(khoa(ngayDang(now)));
}

// Vẽ ảnh bằng Chromium (Playwright của thư mục tests) với đúng mã vẽ của app
async function veAnh({ d, m, y }) {
  const require = createRequire(join(ROOT, 'tests', 'package.json'));
  const { chromium } = require('@playwright/test');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body></body>' });
      const f = join(ROOT, decodeURIComponent(url.pathname));
      if (url.pathname.startsWith('/js/') && existsSync(f)) return route.fulfill({ contentType: extname(f) === '.js' ? 'text/javascript' : 'application/octet-stream', body: readFileSync(f) });
      return route.abort();
    });
    await page.goto('http://localhost/');
    const dataUrl = await page.evaluate(async ([dd, mm, yy]) => {
      const T = await import('/js/tu-vi.js');
      await document.fonts.ready;
      return T.drawDailyGridImage(dd, mm, yy).toDataURL('image/png');
    }, [d, m, y]);
    return Buffer.from(dataUrl.split(',')[1], 'base64');
  } finally { await browser.close(); }
}

async function dangAnh(png, noiDung) {
  const FB_PAGE_ID = (process.env.FB_PAGE_ID || '').trim();
  const FB_PAGE_TOKEN = (process.env.FB_PAGE_TOKEN || '').trim();
  if (!FB_PAGE_ID || !FB_PAGE_TOKEN) throw new Error('chưa đặt FB_PAGE_ID và FB_PAGE_TOKEN');
  const form = new FormData();
  form.set('access_token', FB_PAGE_TOKEN);
  form.set('message', noiDung);
  form.set('source', new Blob([png], { type: 'image/png' }), 'tu-vi.png');
  const res = await fetch(`${GRAPH}/${FB_PAGE_ID}/photos`, { method: 'POST', body: form });
  const kq = await res.json().catch(() => ({}));
  if (res.ok && (kq.post_id || kq.id)) return kq.post_id || kq.id;
  // Không đăng được ảnh → đăng chữ kèm liên kết app
  console.error(`! Không đăng được ảnh (${kq.error?.message || res.status}), đăng chữ thay thế`);
  const body = new URLSearchParams({ message: noiDung, link: 'https://app.dvt-treebook.com/tu-vi/', access_token: FB_PAGE_TOKEN });
  const r2 = await fetch(`${GRAPH}/${FB_PAGE_ID}/feed`, { method: 'POST', body });
  const k2 = await r2.json().catch(() => ({}));
  if (!r2.ok || !k2.id) throw new Error(`Facebook từ chối: ${k2.error?.message || r2.status}`);
  return k2.id;
}

async function main() {
  if (process.argv.includes('--kiem-tra')) { console.log(`can=${canDang() ? 1 : 0}`); return; }
  const chon = arg('--ngay');
  const n = chon ? (([y, m, d]) => ({ d, m, y }))(chon.split('-').map(Number)) : ngayDang();
  const noiDung = dailyPostText(n.d, n.m, n.y);
  const png = await veAnh(n);
  if (process.argv.includes('--thu')) {
    const out = join(TU_VI, 'thu');
    await mkdir(out, { recursive: true });
    await writeFile(join(out, `${khoa(n)}.png`), png);
    await writeFile(join(out, `${khoa(n)}.txt`), noiDung);
    console.log(`✓ Chạy thử: đã tạo ${join(out, khoa(n))}.png và .txt (không đăng)`);
    return;
  }
  if (!chon && !canDang()) { console.log('Chưa đến 13:00 hoặc đã đăng bài ngày mai.'); return; }
  const id = await dangAnh(png, noiDung);
  await mkdir(TU_VI, { recursive: true });
  await appendFile(DA_DANG, `${khoa(n)}\n`);
  console.log(`✓ Đã đăng tử vi ngày ${khoa(n)}, mã ${id}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(`✗ ${e.message}`); process.exit(1); });
