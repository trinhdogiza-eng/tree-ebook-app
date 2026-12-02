// Lõi xếp chữ (js/typeset.js): tự chọn chỗ xuống dòng cho đoạn văn tiếng Việt như sách in.
const { test, expect } = require('@playwright/test');
const { serveApp, realErrors, makeEpub, addBook, openFirstBook } = require('../helpers');
const { VI_PARAS } = require('../fixtures-vi');

// Chờ tới khi vị trí đứng yên (xem reader.spec.js)
async function settled(page) {
  let last = null; let same = 0;
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(200);
    const now = await page.evaluate(() => window.__R.cfi);
    same = now && now === last ? same + 1 : 0;
    if (same >= 3) return now;
    last = now;
  }
  return last;
}

let errors;
test.beforeEach(async ({ page }) => { errors = await serveApp(page); });
test.afterEach(async () => { expect(realErrors(errors), 'Không được có lỗi JavaScript').toEqual([]); });

const withSettings = (page, s) => page.addInitScript((x) => {
  const old = JSON.parse(localStorage.getItem('settings') || '{}');
  localStorage.setItem('settings', JSON.stringify({ ...old, ...x }));
}, s);

// Đọc các dòng thật trên màn hình của mỗi đoạn: [[chữ dòng 1, chữ dòng 2, …], …]
const renderedLines = (page) => page.evaluate(() => {
  const f = document.querySelector('#viewer iframe');
  const doc = f.contentDocument;
  const out = [];
  for (const p of doc.querySelectorAll('p')) {
    const lines = [];
    let top = null;
    const walker = doc.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    const r = doc.createRange();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      for (let i = 0; i < n.length; i++) {
        r.setStart(n, i); r.setEnd(n, i + 1);
        const q = r.getClientRects()[0];
        if (!q || q.width === 0) continue;
        const key = `${Math.round(q.top)}|${Math.floor(q.left / f.contentWindow.innerWidth)}`;
        if (key !== top) { lines.push(''); top = key; }
        lines[lines.length - 1] += n.nodeValue[i];
      }
    }
    out.push(lines.map((l) => l.replace(/[ ⁠]/g, ' ').replace(/\s+/g, ' ').trim()));
  }
  return out;
});

test('xếp chữ tiếng Việt: mọi đoạn được xếp, chữ giữ nguyên, theo quy tắc ngắt dòng', async ({ page }) => {
  await withSettings(page, { pageAnim: 'slide' });
  await page.goto('/');
  await addBook(page, await makeEpub({ texts: VI_PARAS }));
  await openFirstBook(page);
  await page.waitForFunction(() => document.querySelector('#viewer iframe')?.contentDocument?.documentElement.dataset.typeset);
  const st = await page.evaluate(() => document.querySelector('#viewer iframe').contentDocument.documentElement.dataset.typeset);
  expect(st).toBe(`${VI_PARAS.length}/${VI_PARAS.length}`);
  // Nội dung chữ (bỏ ký tự điều khiển của lõi xếp chữ) giữ nguyên, độ dài từng nút chữ không đổi (vị trí CFI giữ nguyên)
  const texts = await page.evaluate(() => [...document.querySelector('#viewer iframe').contentDocument.querySelectorAll('p')]
    .map((p) => p.textContent.replace(/⁠/g, '').replace(/ /g, ' ')));
  const strip = (h) => h.replace(/<[^>]+>/g, '');
  expect(texts).toEqual(VI_PARAS.map(strip));
  const lines = await renderedLines(page);
  for (const para of lines) {
    for (let i = 0; i < para.length; i++) {
      expect(para[i], 'không dòng nào kết thúc bằng dấu mở ngoặc').not.toMatch(/[“(«]$/);
      expect(para[i], 'gạch đầu lời thoại không bị bỏ lại 1 mình').not.toMatch(/^[–—-]$/);
      if (i > 0) expect(para[i], 'dấu câu không bị đẩy xuống đầu dòng').not.toMatch(/^[!?:;,.»”)]/);
    }
  }
});

test('xếp chữ: tắt trong cài đặt thì để trình duyệt tự xếp', async ({ page }) => {
  await withSettings(page, { pageAnim: 'slide', typeset: false });
  await page.goto('/');
  await addBook(page, await makeEpub({ texts: VI_PARAS }));
  await openFirstBook(page);
  await page.waitForTimeout(800);
  const n = await page.evaluate(() => document.querySelector('#viewer iframe').contentDocument.querySelectorAll('[data-ts]').length);
  expect(n).toBe(0);
});

test('xếp chữ: lật trang và đóng/mở lại vẫn đúng vị trí', async ({ page }) => {
  await withSettings(page, { pageAnim: 'curl3d' });
  await page.goto('/');
  await addBook(page, await makeEpub({ texts: [...VI_PARAS, ...VI_PARAS, ...VI_PARAS] }));
  await openFirstBook(page);
  await settled(page);
  for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowRight'); await settled(page); }
  const at = await page.evaluate(() => window.__R.cfi);
  await page.locator('#btnBack').click();
  await openFirstBook(page);
  expect(await settled(page)).toBe(at);
});

test('Knuth–Plass: tránh dòng cuối 1 chữ và giữ "năm 1975", tên riêng khi có thể', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(async () => {
    const { _internal: T } = await import('/js/typeset.js');
    const words = (s) => s.split(' ').map((text) => ({ text, w: text.length * 8, inner: [] }));
    const mk = (s) => { const boxes = words(s); return { boxes, glues: boxes.slice(1).map(() => ({ w: 4 })) }; };
    const a = mk('Một hai ba bốn năm sáu bảy tám chín mười mười một mười hai mười ba xong');
    const lonely = (tok, br) => br && (tok.boxes.length - 1) - br[br.length - 1] === 1;
    const W = 150;
    const kp = T.breakLines(a, W, W, 1), gr = T.greedy(a, W, W);
    const b = mk('Hôm ấy là năm 1975 khi ông Nguyễn Văn Bình về');
    const kb = T.breakLines(b, 92, 92, 1);
    const ends = kb.map((i) => b.boxes[i].text);
    return { kpLonely: lonely(a, kp), grLonely: lonely(a, gr), ends };
  });
  expect(r.kpLonely).toBe(false);
  expect(r.ends).not.toContain('năm');
});
