// App Android (android-app): trang chạy trong app thì đọc to bằng giọng của máy qua plugin TreeSpeech (chạy nền khi
// khoá máy). Ở đây giả lập plugin: nhận loạt câu, "đọc" lần lượt và báo câu đang đọc.
const { test, expect } = require('@playwright/test');
const { serveApp, realErrors, makeEpub, addBook, openFirstBook } = require('../helpers');

test('app Android: đọc to gửi cả loạt câu cho máy, tô câu đang đọc, tạm dừng/đọc tiếp/dừng', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'giả lập điện thoại Android');
  const errors = await serveApp(page);
  await page.addInitScript(() => {
    const L = {}; const log = (window.__ttsLog = []);
    let q = []; let timer = null; let playing = false;
    const emit = (ev, d) => (L[ev] || []).forEach((f) => f(d));
    const tick = () => {
      clearTimeout(timer);
      if (!playing || !q.length) return;
      const it = q[0];
      emit('start', { id: it.id, left: q.length - 1 });
      timer = setTimeout(() => { q.shift(); emit('done', { id: it.id, left: q.length }); if (!q.length) emit('end', {}); tick(); }, 150);
    };
    window.Capacitor = {
      isNativePlatform: () => true,
      Plugins: { TreeSpeech: {
        addListener: (ev, f) => { (L[ev] ||= []).push(f); return { remove() {} }; },
        speak: async (o) => { log.push(['speak', o.items.length, o.replace, o.rate]); if (o.replace) q = []; q.push(...o.items); playing = true; if (o.replace || q.length === o.items.length) tick(); },
        pause: async () => { log.push(['pause']); playing = false; clearTimeout(timer); },
        resume: async () => { log.push(['resume']); playing = true; tick(); },
        stop: async () => { log.push(['stop']); playing = false; q = []; clearTimeout(timer); },
        setRate: async (o) => { log.push(['rate', o.rate]); },
        getVoices: async () => ({ voices: [{ name: 'vi-vn-x-gft-local', lang: 'vi-VN', network: false, quality: 400 }] }),
      } },
    };
  });
  await page.goto('/');
  await addBook(page, await makeEpub({ title: 'Đọc trong app', chapters: 2, paras: 30 }));
  await openFirstBook(page);
  const line0 = await page.evaluate(() => window.__R.line);
  await page.evaluate(() => document.getElementById('btnTts').click());
  await expect.poll(() => page.evaluate(() => window.__ttsLog[0]?.[0])).toBe('speak');
  const first = await page.evaluate(() => window.__ttsLog[0]);
  expect(first[1]).toBeGreaterThan(20);  // gửi sẵn cả loạt câu
  expect(first[2]).toBe(true);
  // câu đang đọc thay đổi → lưu vị trí theo câu
  await expect.poll(() => page.evaluate(() => window.__R.line), { timeout: 5000 }).not.toBe(line0);
  await page.click('#ttsPlay'); // tạm dừng
  await expect.poll(() => page.evaluate(() => window.__ttsLog.some((x) => x[0] === 'pause'))).toBe(true);
  await page.click('#ttsPlay'); // đọc tiếp
  await expect.poll(() => page.evaluate(() => window.__ttsLog.some((x) => x[0] === 'resume'))).toBe(true);
  // sắp hết loạt câu → tự gửi thêm (không cần trang chạy liên tục)
  await expect.poll(() => page.evaluate(() => window.__ttsLog.filter((x) => x[0] === 'speak').length), { timeout: 15_000 }).toBeGreaterThan(1);
  await page.click('#ttsStop');
  await expect.poll(() => page.evaluate(() => window.__ttsLog.some((x) => x[0] === 'stop'))).toBe(true);
  // danh sách giọng lấy từ máy
  await page.click('#btnSettings');
  await page.click('.set-tabs [data-tab="voice"]');
  await expect(page.locator('#ttsVoiceSel option[value="d:vi-vn-x-gft-local"]')).toHaveCount(1);
  expect(realErrors(errors)).toEqual([]);
});

test('web (không phải app): bỏ tab Tệp và các thử nghiệm đọc', async ({ page }) => {
  const errors = await serveApp(page);
  await page.goto('/');
  await addBook(page, await makeEpub({ title: 'Web' }));
  await openFirstBook(page);
  await page.click('#btnSettings');
  expect(await page.locator('.set-tabs [data-tab="file"]').count()).toBe(0);
  await page.click('.set-tabs [data-tab="voice"]');
  expect(await page.locator('#ttsEngineSel option[value="vieneu"]').count()).toBe(0);
  for (const id of ['abState', 'abMakeBtn', 'abFolderBtn', 'abAutoSel', 'bgVoiceSel', 'openVoiceSel']) {
    await expect(page.locator(`#${id}`)).toBeHidden();
  }
  expect(realErrors(errors)).toEqual([]);
});
