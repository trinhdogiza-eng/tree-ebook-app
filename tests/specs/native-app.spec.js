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
  // trong app vẫn có giọng VieNeu (web thì không)
  await expect(page.locator('#ttsEngineSel option[value="vieneu"]')).toHaveCount(1);
  await expect(page.locator('#ttsEngineSel')).toHaveValue('device'); // mặc định trong app: giọng Google của máy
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

test('app Android: đăng nhập Google mở bằng Chrome rồi nhận kết quả quay về app', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'giả lập điện thoại Android');
  const errors = await serveApp(page);
  await page.route('https://www.googleapis.com/**', (route) => {
    if (route.request().url().includes('/oauth2/v3/userinfo')) return route.fulfill({ json: { email: 'nguoi@doc.vn' } });
    return route.fulfill({ json: { files: [] } });
  });
  await page.addInitScript(() => {
    const L = {}; window.__opened = [];
    window.__appUrl = (url) => (L.appUrlOpen || []).forEach((f) => f({ url }));
    window.Capacitor = {
      isNativePlatform: () => true,
      Plugins: {
        Browser: { open: async (o) => { window.__opened.push(o.url); }, close: async () => {} },
        App: { addListener: (ev, f) => { (L[ev] ||= []).push(f); return { remove() {} }; }, getLaunchUrl: async () => ({}) },
      },
    };
  });
  await page.goto('/');
  await page.evaluate(() => document.getElementById('btnGDrive').click());
  await expect.poll(() => page.evaluate(() => window.__opened.length)).toBe(1);
  const url = new URL(await page.evaluate(() => window.__opened[0]));
  expect(url.origin).toBe('https://accounts.google.com');
  const state = url.searchParams.get('state');
  expect(state).toMatch(/^app_/);
  expect(page.url()).not.toContain('accounts.google.com'); // trang app không bị chuyển đi
  // Chrome đưa kết quả về app → app nạp lại trang và lưu phiên đăng nhập
  await page.evaluate((s) => window.__appUrl(`com.dvttreebook.app://auth?state=${s}&access_token=tok123&expires_in=3600&token_type=Bearer`), state);
  await page.waitForLoadState('load');
  await page.waitForFunction(() => !location.search && !location.hash);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cloudSession') || 'null')?.accessToken)).toBe('tok123');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cloudSession')).email)).toBe('nguoi@doc.vn');
  expect(page.url()).not.toContain('tok123');
  expect(realErrors(errors)).toEqual([]);
});

test('trang Google chuyển về (trong Chrome) với state app_ → trang đưa kết quả về app', async ({ page }) => {
  await serveApp(page);
  await page.route(/^(intent|com\.dvttreebook\.app):/, (r) => r.abort());
  await page.goto('/?state=app_abc#access_token=tok9&expires_in=3600');
  await expect(page).toHaveURL(/app-return\.html/);
  const href = await page.locator('#back').getAttribute('href');
  expect(href).toMatch(/^(intent:\/\/|com\.dvttreebook\.app:\/\/)auth\?/);
  expect(href).toContain('access_token=tok9');
  expect(href).toContain('state=app_abc');
});

test.describe('iPhone (web)', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  test('iPhone: có lại phần đọc tiếp bằng giọng AI khi khoá màn hình (bật lại cho máy đã bị tắt)', async ({ page }) => {
    const errors = await serveApp(page);
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('settings', JSON.stringify({ bgVoice: 'off' })); }
    });
    await page.goto('/');
    await addBook(page, await makeEpub({ title: 'iPhone' }));
    await openFirstBook(page);
    await page.click('#btnSettings');
    await page.click('.set-tabs [data-tab="voice"]');
    await expect(page.locator('#bgVoiceSel')).toBeVisible();
    await expect(page.locator('#openVoiceSel')).toBeVisible();
    expect(await page.locator('#bgVoiceSel').inputValue()).toBe('vi_VN-vais1000-medium');
    expect(await page.locator('#ttsEngineSel option[value="vieneu"]').count()).toBe(0); // VieNeu vẫn ẩn
    // chọn "Dừng đọc" thì giữ nguyên (chỉ bật lại 1 lần)
    await page.locator('#bgVoiceSel').selectOption('off');
    await page.waitForTimeout(300);
    await page.reload();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('settings')).bgVoice)).toBe('off');
    expect(realErrors(errors)).toEqual([]);
  });
});
