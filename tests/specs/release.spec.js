// Kiểm tra trước khi phát hành: tránh các lỗi làm app không mở được khi ngoại tuyến hoặc không nhận bản mới.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { serveApp, realErrors } = require('../helpers');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('số bản cập nhật trong app.js trùng với bộ nhớ đệm của sw.js', () => {
  const build = /const APP_BUILD = (\d+)/.exec(read('js/app.js'))[1];
  const cache = /const CACHE = 'epub-reader-v(\d+)'/.exec(read('sw.js'))[1];
  expect(cache, 'Tăng cả APP_BUILD (js/app.js) và CACHE (sw.js) mỗi lần phát hành').toBe(build);
});

test('mọi tệp trong danh sách lưu sẵn của sw.js đều tồn tại', () => {
  const shell = /const SHELL = \[([\s\S]*?)\];/.exec(read('sw.js'))[1];
  const files = [...shell.matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((f) => !f.startsWith('http') && f !== './');
  for (const f of files) expect(fs.existsSync(path.join(ROOT, f)), `${f} có trong sw.js nhưng không có trong repo`).toBe(true);
});

test('mọi tệp js của app đều có trong danh sách lưu sẵn (để mở được khi ngoại tuyến)', () => {
  const sw = read('sw.js');
  for (const f of fs.readdirSync(path.join(ROOT, 'js'))) expect(sw, `Thêm 'js/${f}' vào SHELL trong sw.js`).toContain(`'js/${f}'`);
});

test.describe('nhật ký lỗi', () => {
  test('ghi lại lỗi JavaScript và bỏ thông tin riêng tư', async ({ page }) => {
    const errors = await serveApp(page);
    await page.goto('/');
    await page.evaluate(() => {
      setTimeout(() => { throw new Error('thử lỗi access_token=abc123 của ai@gmail.com'); });
      Promise.reject(new Error('thử promise lỗi'));
    });
    await page.waitForTimeout(300);
    const log = await page.evaluate(() => JSON.parse(localStorage.getItem('errLog') || '[]'));
    expect(log.map((x) => x.msg)).toEqual(['thử lỗi access_token=… của …@…', 'thử promise lỗi']);
    expect(log[0].v).toMatch(/^\d+\.\d+\+\d+$/);
    // 2 lỗi trên là cố ý tạo ra
    expect(realErrors(errors).filter((e) => !/thử/.test(e))).toEqual([]);
  });
});
