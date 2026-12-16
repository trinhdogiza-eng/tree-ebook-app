// Service worker cô lập trang (COOP/COEP) để giọng AI chạy nhiều luồng. Trang cô lập thì Chrome Android chỉ chạy
// Web Worker khi tệp worker cũng có COEP — trước bản 2.36 worker giọng VieNeu chết ngay: "Không chạy được giọng VieNeu".
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
// Các thử nghiệm đọc to trên web đã tắt mặc định → bật lại để kiểm thử
test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem('treeExperiments', '1')); });
// App tự tải lại trang khi service worker vừa nhận quyền (để cô lập) → trùng lúc với page.goto bên dưới thì Playwright
// báo "navigation interrupted". Đánh dấu đã thử cô lập để app không tự tải lại; bài này tự mở lại trang.
test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem('isoTried', String(Date.now()))); });

const ROOT = path.resolve(__dirname, '../..');
const NM = path.join(__dirname, '../node_modules');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };

test.use({ serviceWorkers: 'allow' });

test('trang cô lập: worker giọng VieNeu vẫn chạy được', async ({ context, page }, info) => {
  test.skip(info.project.name !== 'phone', 'chỉ cần chạy 1 lần');
  // Máy chủ giả như GitHub Pages: không có header COOP/COEP — service worker tự thêm
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    let file;
    if (url.hostname === 'localhost') file = path.join(ROOT, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    else if (url.hostname === 'cdn.jsdelivr.net') {
      const m = /^\/npm\/((?:@[^/]+\/)?[^@/]+)@[^/]+\/(.*)$/.exec(url.pathname);
      if (m) file = path.join(NM, m[1], m[2]);
    }
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.abort();
    return route.fulfill({ status: 200, headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin' }, body: fs.readFileSync(file) });
  });
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 30_000 });
  await page.goto('/');
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);
  const r = await page.evaluate(() => new Promise((res) => {
    const w = new Worker('/vieneu/worker.js', { type: 'module' });
    w.onerror = (e) => res(`worker lỗi: ${e.message}`);
    w.onmessage = ({ data }) => { if (data.type === 'error') res('chạy'); }; // chưa tải model → báo lỗi phonemize = worker đã chạy
    w.postMessage({ type: 'phonemize', text: 'a' });
    setTimeout(() => res('không phản hồi'), 15_000);
  }));
  expect(r).toBe('chạy');
});
