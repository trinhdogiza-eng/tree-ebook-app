// Sách nói làm sẵn (tools/sach-noi → Google Drive): app tìm đúng thư mục theo mã sách, phát tệp âm thanh từng chương
// bằng 1 thẻ <audio>, tô câu theo mốc thời gian, tự sang chương sau, hết phần có sách nói thì đọc tiếp bằng bộ đọc khác.
const { test, expect } = require('@playwright/test');
const { serveApp, realErrors, makeEpub, addBook, openFirstBook } = require('../helpers');

const ROOT = 'rootFolder1234567890';
const FOLDER = 'bookFolder1234567890';

// WAV im lặng (8 kHz) dài `sec` giây
function wav(sec) {
  const n = Math.round(sec * 8000);
  const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  return b;
}

let errors;
test.beforeEach(async ({ page }) => { errors = await serveApp(page); });
test.afterEach(async () => { expect(realErrors(errors), 'Không được có lỗi JavaScript').toEqual([]); });

test('sách nói: tìm theo mã sách trên Drive, phát từng chương, tô câu, hết phần có âm thanh thì đọc tiếp giọng khác', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'chỉ cần chạy 1 lần');
  await page.goto('/');
  await addBook(page, await makeEpub({ title: 'Sách nói thử', chapters: 3, paras: 4 }));
  await openFirstBook(page);
  // Câu của chương 1 và 2 (giống công cụ Python tách) → mốc 1 giây mỗi câu
  const { id, chapters } = await page.evaluate(async () => {
    const R = window.__R;
    const out = [];
    for (const idx of [0, 1]) {
      const sec = R.book.spine.get(idx);
      const doc = await sec.load(R.book.load.bind(R.book));
      const segs = window.__segs({ document: doc.ownerDocument || doc }, null);
      out.push({ index: idx, href: sec.href, file: `c000${idx}.mp3`, dur: segs.length,
        sents: segs.map((s, k) => ({ text: s.text, t: k, e: k + 0.8 })) });
    }
    return { id: R.id, chapters: out };
  });
  const manifest = { version: 1, bookId: id, title: 'Sách nói thử', voice: 'Hải Đăng', format: 'mp3', chapters };
  const files = { m1: Buffer.from(JSON.stringify(manifest)), a0: wav(chapters[0].dur), a1: wav(chapters[1].dur) };
  const calls = [];
  await page.route('https://www.googleapis.com/drive/v3/**', (route) => {
    const u = new URL(route.request().url());
    const cors = { 'Access-Control-Allow-Origin': '*' };
    const q = u.searchParams.get('q') || '';
    calls.push(q || u.pathname);
    if (q.includes(`'${ROOT}' in parents`)) {
      return route.fulfill({ headers: cors, json: { files: [
        { id: 'other', name: 'Cuốn khác [abc-1]', mimeType: 'application/vnd.google-apps.folder' },
        { id: FOLDER, name: `Sách nói thử [${id}]`, mimeType: 'application/vnd.google-apps.folder' }] } });
    }
    if (q.includes(`'${FOLDER}' in parents`)) {
      return route.fulfill({ headers: cors, json: { files: [
        { id: 'm1', name: 'sach-noi.json' }, { id: 'a0', name: 'c0000.mp3' }, { id: 'a1', name: 'c0001.mp3' }] } });
    }
    const f = u.pathname.split('/').pop();
    if (files[f]) return route.fulfill({ headers: cors, body: files[f] });
    return route.fulfill({ status: 404, headers: cors, json: {} });
  });

  // Đặt link thư mục sách nói ở Aa → Đọc to
  await page.click('#btnSettings');
  await page.click('.set-tabs [data-tab="voice"]');
  await expect(page.locator('#abState')).toHaveText(/Chưa có thư mục/);
  page.once('dialog', (d) => d.accept(`https://drive.google.com/drive/folders/${ROOT}?usp=sharing`));
  await page.click('#abFolderBtn');
  await expect(page.locator('#abState')).toHaveText(/có sách nói ✓ · giọng Hải Đăng · 2 chương/);
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.querySelector('#settingsPanel [data-close], #settingsPanel .close')?.click());

  // Bấm đọc to → phát tệp âm thanh của chương đang mở
  await page.evaluate(() => document.getElementById('btnTts').click());
  await expect.poll(() => page.evaluate(() => window.__ab.state)).toBe('playing');
  await expect.poll(() => page.evaluate(() => window.__ab.audio.currentTime), { timeout: 10_000 }).toBeGreaterThan(1);
  // Tô câu theo mốc thời gian (câu đang đọc là câu thứ ≥ 1)
  await expect.poll(() => page.evaluate(() => window.__ab.idx)).toBeGreaterThan(0);
  expect(await page.evaluate(() => !!window.__ab.current?.range)).toBe(true);
  expect(await page.evaluate(() => window.__ab.audio.playbackRate)).toBe(1.5);

  // Gần hết chương 1 → tự sang chương 2
  await page.evaluate(() => { const a = window.__ab.audio; a.currentTime = a.duration - 0.2; });
  await expect.poll(() => page.evaluate(() => window.__ab.ch?.index), { timeout: 10_000 }).toBe(1);
  // Tạm dừng / đọc tiếp
  await page.evaluate(() => window.__ab.pause());
  expect(await page.evaluate(() => window.__ab.audio.paused)).toBe(true);
  await page.evaluate(() => window.__ab.resume());
  await expect.poll(() => page.evaluate(() => window.__ab.audio.paused)).toBe(false);

  // Chương 3 chưa có sách nói → đọc tiếp bằng bộ đọc khác, báo cho người dùng
  // (máy kiểm thử không có giọng đọc: giữ câu đầu "đang đọc" để không chạy vụt đến hết sách)
  await page.evaluate(() => { speechSynthesis.speak = () => {}; });
  await page.evaluate(() => { const a = window.__ab.audio; a.currentTime = a.duration - 0.2; });
  await expect(page.locator('#toastMsg')).toHaveText(/chưa có sách nói/, { timeout: 10_000 });
  expect(await page.evaluate(() => window.__ab.state)).toBe('idle');
  expect(calls.filter((c) => c.endsWith('/a0')).length).toBe(1); // tải 1 lần, sau đó dùng bản trong máy
});
