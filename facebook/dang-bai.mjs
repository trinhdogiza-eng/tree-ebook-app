// Đăng các bài đã duyệt trong facebook/bai-dang/ lên Page Facebook khi đến giờ.
// Bài nằm trong thư mục này trên nhánh main nghĩa là đã được duyệt (merge PR = duyệt).
// Đăng xong, bài được chuyển sang facebook/da-dang/ kèm mã bài trên Facebook.
//
// Chạy thử không đăng thật:  node facebook/dang-bai.mjs --thu
// Biến môi trường khi đăng thật: FB_PAGE_ID, FB_PAGE_TOKEN (đặt trong GitHub Secrets).

import { readdir, readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const THU_MUC = dirname(fileURLToPath(import.meta.url));
const CHO_DANG = join(THU_MUC, 'bai-dang');
const DA_DANG = join(THU_MUC, 'da-dang');
const GRAPH = `https://graph.facebook.com/${process.env.FB_GRAPH_VERSION || 'v27.0'}`;
const CHAY_THU = process.argv.includes('--thu');

// Đọc một bài: phần đầu giữa hai dòng "---" là thông tin, phần sau là nội dung.
export function docBai(vanBan) {
  const m = vanBan.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('thiếu phần đầu --- ... ---');
  const thongTin = {};
  for (const dong of m[1].split('\n')) {
    const i = dong.indexOf(':');
    if (i > 0) thongTin[dong.slice(0, i).trim()] = dong.slice(i + 1).trim();
  }
  const noiDung = m[2].trim();
  if (!noiDung) throw new Error('nội dung trống');
  if (!thongTin.dang_luc) throw new Error('thiếu dang_luc');
  // Giờ Việt Nam (UTC+7), dạng "2026-12-03 19:00".
  const luc = new Date(thongTin.dang_luc.replace(' ', 'T') + ':00+07:00');
  if (isNaN(luc)) throw new Error(`dang_luc không hợp lệ: ${thongTin.dang_luc}`);
  return { luc, lienKet: thongTin.lien_ket || '', noiDung };
}

async function dangLenPage({ noiDung, lienKet }) {
  const FB_PAGE_ID = (process.env.FB_PAGE_ID || '').trim();
  const FB_PAGE_TOKEN = (process.env.FB_PAGE_TOKEN || '').trim();
  if (!FB_PAGE_ID || !FB_PAGE_TOKEN) throw new Error('chưa đặt FB_PAGE_ID và FB_PAGE_TOKEN');
  const body = new URLSearchParams({ message: noiDung, access_token: FB_PAGE_TOKEN });
  if (lienKet) body.set('link', lienKet);
  const res = await fetch(`${GRAPH}/${FB_PAGE_ID}/feed`, { method: 'POST', body });
  const kq = await res.json().catch(() => ({}));
  if (!res.ok || !kq.id) throw new Error(`Facebook từ chối: ${kq.error?.message || res.status}`);
  return kq.id;
}

async function main() {
  // Đăng hết bài thì git không giữ thư mục trống → coi như không có bài chờ
  const tep = (await readdir(CHO_DANG).catch((e) => { if (e.code === 'ENOENT') return []; throw e; }))
    .filter(t => t.endsWith('.md')).sort();
  const bayGio = new Date();
  let loi = 0;
  for (const ten of tep) {
    const duongDan = join(CHO_DANG, ten);
    let bai;
    try { bai = docBai(await readFile(duongDan, 'utf8')); }
    catch (e) { console.error(`✗ ${ten}: ${e.message}`); loi++; continue; }
    if (bai.luc > bayGio) { console.log(`… ${ten}: chờ đến ${bai.luc.toISOString()}`); continue; }
    if (CHAY_THU) { console.log(`✓ ${ten}: sẽ đăng (chạy thử, không đăng thật)`); continue; }
    try {
      const id = await dangLenPage(bai);
      await mkdir(DA_DANG, { recursive: true });
      const goc = await readFile(duongDan, 'utf8');
      await writeFile(duongDan, goc.replace(/^---\n/, `---\nma_bai_facebook: ${id}\nda_dang_luc: ${bayGio.toISOString()}\n`));
      await rename(duongDan, join(DA_DANG, ten));
      console.log(`✓ ${ten}: đã đăng, mã ${id}`);
    } catch (e) { console.error(`✗ ${ten}: ${e.message}`); loi++; }
  }
  if (loi) process.exit(1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
