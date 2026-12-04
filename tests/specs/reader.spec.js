// Các luồng chính của Tree Ebook: mở app, thêm sách, đọc, lật trang, giữ vị trí.
const { test, expect } = require('@playwright/test');
const { serveApp, realErrors, makeEpub, addBook, openFirstBook } = require('../helpers');

const cmp = (page, a, b) => page.evaluate(([x, y]) => new window.ePub.CFI().compare(x, y), [a, b]);
const cfi = (page) => page.evaluate(() => window.__R.cfi);
// Chờ tới khi vị trí đứng yên: lật trang có hiệu ứng trượt, và khi lật lùi epub.js báo vị trí trễ hơn
async function settled(page) {
  let last = null; let same = 0;
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(200);
    const now = await cfi(page);
    same = now && now === last ? same + 1 : 0;
    if (same >= 3) return now;
    last = now;
  }
  return last;
}
async function turnPages(page, key, n) {
  for (let i = 0; i < n; i++) { await page.keyboard.press(key); await settled(page); }
}

let errors;
test.beforeEach(async ({ page }) => {
  errors = await serveApp(page);
});
test.afterEach(async () => {
  expect(realErrors(errors), 'Không được có lỗi JavaScript').toEqual([]);
});

test('mở app: thư viện trống hiện hướng dẫn, không lỗi', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#emptyState')).toBeVisible();
  await expect(page).toHaveTitle(/Tree Ebook/);
});

test('thêm EPUB rồi mở đọc được', async ({ page }) => {
  await page.goto('/');
  await addBook(page, await makeEpub({ title: 'Gốc đa đầu làng' }));
  await expect(page.locator('#bookGrid .book .t')).toHaveText('Gốc đa đầu làng');
  await openFirstBook(page);
  await expect(page.locator('#reader')).toHaveClass(/active/);
  await expect(page.locator('#rTitle')).toHaveText('Gốc đa đầu làng');
  const frame = page.frameLocator('#viewer iframe').first();
  await expect(frame.locator('h1')).toHaveText('Chương 1');
});

test('lật tới rồi lật lui về đúng trang ban đầu (không trôi trang)', async ({ page }) => {
  await page.goto('/');
  await addBook(page, await makeEpub());
  await openFirstBook(page);
  const start = await settled(page);
  await turnPages(page, 'ArrowRight', 4);
  const forward = await cfi(page);
  expect(await cmp(page, forward, start), 'lật tới phải đi về phía sau').toBe(1);
  await turnPages(page, 'ArrowLeft', 4);
  expect(await cfi(page)).toBe(start);
});

test('lật qua hết chương sang chương kế rồi quay lại', async ({ page }) => {
  await page.goto('/');
  await addBook(page, await makeEpub({ paras: 12 }));
  await openFirstBook(page);
  const start = await settled(page);
  const href0 = await page.evaluate(() => window.__R.rendition.location.start.href);
  let n = 0;
  while (n < 30) {
    await turnPages(page, 'ArrowRight', 1); n++;
    if (await page.evaluate(() => window.__R.rendition.location.start.href) !== href0) break;
  }
  expect(await page.evaluate(() => window.__R.rendition.location.start.href)).not.toBe(href0);
  await turnPages(page, 'ArrowLeft', n);
  expect(await cfi(page)).toBe(start);
});

test('đóng sách rồi mở lại: về đúng trang đang đọc', async ({ page }) => {
  await page.goto('/');
  await addBook(page, await makeEpub());
  await openFirstBook(page);
  await settled(page);
  await turnPages(page, 'ArrowRight', 3);
  const at = await cfi(page);
  await page.locator('#btnBack').click();
  await expect(page.locator('#library')).toHaveClass(/active/);
  await openFirstBook(page);
  expect(await settled(page)).toBe(at);
});

test('tải lại trang: vẫn nhớ sách và vị trí', async ({ page }) => {
  await page.goto('/');
  await addBook(page, await makeEpub());
  await openFirstBook(page);
  await settled(page);
  await turnPages(page, 'ArrowRight', 2);
  const at = await cfi(page);
  await page.waitForTimeout(300); // lưu vào IndexedDB
  await page.reload();
  // App tự mở lại cuốn đang đọc dở; nếu không thì mở từ thư viện
  const reopened = await page.waitForFunction(() => window.__R?.cfi, null, { timeout: 8000 }).then(() => true, () => false);
  if (!reopened) await openFirstBook(page);
  expect(await settled(page)).toBe(at);
});

test('đổi cỡ chữ: trang mới vẫn chứa đoạn đang đọc', async ({ page }) => {
  await page.goto('/');
  await addBook(page, await makeEpub());
  await openFirstBook(page);
  await settled(page);
  await turnPages(page, 'ArrowRight', 3);
  const before = await cfi(page);
  await page.locator('#btnSettings').click();
  await page.locator('#fontUp').click();
  await page.waitForTimeout(800);
  const loc = await settled(page);
  const end = await page.evaluate(() => window.__R.rendition.location.end.cfi);
  // Đầu trang cũ phải nằm trong trang mới (start ≤ before ≤ end)
  expect(await cmp(page, loc, before)).toBeLessThanOrEqual(0);
  expect(await cmp(page, before, end)).toBeLessThanOrEqual(0);
});

for (const anim of ['slide', 'curl', 'curl3d']) {
  test(`hiệu ứng lật trang (${anim}): lật tới/lui không trôi trang`, async ({ page }) => {
    await page.addInitScript((a) => {
      const s = JSON.parse(localStorage.getItem('settings') || '{}');
      localStorage.setItem('settings', JSON.stringify({ ...s, pageAnim: a, pageAnim3d: 1 }));
    }, anim);
    await page.goto('/');
    await addBook(page, await makeEpub({ paras: 40 })); // đủ trang cho 6 lần lật (đoạn văn liền nhau nên ít trang hơn)
    await openFirstBook(page);
    const start = await settled(page);
    const seen = [start];
    for (let i = 0; i < 6; i++) { await turnPages(page, 'ArrowRight', 1); seen.push(await cfi(page)); }
    // Mỗi lần lật tới phải sang trang mới (không đứng yên, không nhảy lùi)
    for (let i = 1; i < seen.length; i++) expect(await cmp(page, seen[i], seen[i - 1]), `lượt lật thứ ${i}`).toBe(1);
    for (let i = seen.length - 2; i >= 0; i--) { await turnPages(page, 'ArrowLeft', 1); expect(await cfi(page), `lật lui về trang ${i + 1}`).toBe(seen[i]); }
  });
}

test('khung đọc đổi chiều cao (iPhone bù khoảng hụt màn hình): dàn lại trang, dòng cuối không bị cắt', async ({ page }) => {
  await page.goto('/');
  await addBook(page, await makeEpub());
  await openFirstBook(page);
  await settled(page);
  await page.evaluate(() => { document.getElementById('viewer').style.bottom = '140px'; });
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const v = document.getElementById('viewer');
    const f = v.querySelector('iframe');
    return { viewer: v.clientHeight, frame: f.getBoundingClientRect().height };
  });
  expect(Math.abs(r.frame - r.viewer)).toBeLessThanOrEqual(2);
});

test('menu nhấn giữ: tạo link chia sẻ thật qua Google Drive (không phải link blob:)', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cloudSession', JSON.stringify({ provider: 'gdrive', email: 'a@b.c', accessToken: 't', expiresAt: Date.now() + 3600e3, scope: 'drive.file' }));
  });
  const calls = [];
  await page.route('https://www.googleapis.com/**', (route) => {
    const req = route.request(); const url = req.url();
    calls.push(`${req.method()} ${new URL(url).pathname}`);
    if (url.includes('/upload/drive/v3/files') && req.method() === 'POST') return route.fulfill({ json: { id: 'abc123' } });
    if (url.includes('/permissions')) return route.fulfill({ json: { id: 'anyoneWithLink' } });
    return route.fulfill({ json: { files: [] } });
  });
  await page.goto('/');
  await addBook(page, await makeEpub({ title: 'Gốc đa đầu làng' }));
  await page.evaluate(() => { delete navigator.share; navigator.clipboard.writeText = async (t) => { window.__copied = t; }; });
  const box = await page.locator('#bookGrid .book').first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 40);
  await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
  await page.click('#bmLink');
  await expect.poll(() => page.evaluate(() => window.__copied)).toBe('https://drive.google.com/file/d/abc123/view?usp=sharing');
  expect(calls).toContain('POST /upload/drive/v3/files');
  expect(calls).toContain('POST /drive/v3/files/abc123/permissions');
  // Tab Tệp trong Aa đã bỏ
  expect(await page.locator('.set-tabs [data-tab="file"]').count()).toBe(0);
});

test('thư viện: nhấn giữ 1 cuốn mở menu của app (không phải menu ảnh của iOS), chia sẻ được tệp', async ({ page }) => {
  await page.goto('/');
  await addBook(page, await makeEpub({ title: 'Gốc đa đầu làng' }));
  const book = page.locator('#bookGrid .book').first();
  // menu ảnh của iOS bị tắt
  expect(require('fs').readFileSync(require('path').join(__dirname, '../../css/style.css'), 'utf8')).toMatch(/\.book img \{[^}]*-webkit-touch-callout: none/);
  // nhấn giữ (giữ chuột 700 ms) → menu riêng, không mở sách
  const box = await book.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 40);
  await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
  await expect(page.locator('#bookMenu')).toBeVisible();
  await expect(page.locator('#bookMenuTitle')).toHaveText('Gốc đa đầu làng');
  await expect(page.locator('#reader')).toBeHidden();
  await page.evaluate(() => { delete navigator.share; delete navigator.canShare; });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bmShare')]);
  expect(require('fs').readFileSync(await dl.path()).subarray(0, 2).toString()).toBe('PK');
  await expect(page.locator('#bookMenu')).toBeHidden();
  // chạm thường vẫn mở sách
  await book.click();
  await expect(page.locator('#reader')).toBeVisible();
});

test('mở lại app: hiện ngay bản sao đúng trang đang đọc, rồi thay bằng sách thật', async ({ page }) => {
  await page.goto('/');
  await addBook(page, await makeEpub());
  await openFirstBook(page);
  await settled(page);
  await turnPages(page, 'ArrowRight', 3);
  const at = await cfi(page);
  await page.waitForTimeout(1200); // lưu bản sao khi trang đứng yên
  const progress = await page.locator('#progressText').textContent();
  await page.reload();
  // Bản sao hiện ra trước khi sách thật nạp xong, cùng chữ trên thanh tiến độ
  await page.locator('#snapView.ready').waitFor({ timeout: 5000 });
  expect(await page.locator('#progressText').textContent()).toBe(progress);
  const text = await page.frameLocator('#snapView iframe').locator('body').textContent();
  expect(text).toContain('Chương 1');
  // Sách thật nạp xong → bản sao biến mất, vẫn đúng trang
  await expect(page.locator('#snapView')).toHaveCount(0, { timeout: 15_000 });
  expect(await settled(page)).toBe(at);
  // Về thư viện → lần sau mở app không hiện bản sao nữa
  await page.locator('#btnBack').click();
  expect(await page.evaluate(() => localStorage.getItem('snapPos'))).toBeNull();
});

test('cỡ chữ là dải kéo: kéo đổi cỡ chữ, nút A nhỏ/A lớn đổi từng nấc', async ({ page }) => {
  await page.goto('/');
  await addBook(page, await makeEpub());
  await openFirstBook(page);
  await page.locator('#btnSettings').click();
  await expect(page.locator('#fontRange')).toBeVisible();
  expect(await page.locator('#fontRange').inputValue()).toBe('100');
  await page.locator('#fontRange').fill('150');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('settings')).fontSize)).toBe(150);
  await expect(page.locator('#fontSizeVal')).toHaveText('150%');
  await page.locator('#fontDown').click();
  await expect(page.locator('#fontSizeVal')).toHaveText('140%');
  expect(await page.locator('#fontRange').inputValue()).toBe('140');
});
