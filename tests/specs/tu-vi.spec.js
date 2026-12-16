// Mục Tử vi (js/tu-vi.js): lịch âm, can chi, vận trình 12 con giáp và lá số theo ngày sinh.
const { test, expect } = require('@playwright/test');
const { serveApp, realErrors } = require('../helpers');

test.describe('tử vi', () => {
  test('lịch âm và can chi đúng với các ngày đã biết', async ({ page }) => {
    await serveApp(page);
    await page.goto('/');
    const r = await page.evaluate(async () => {
      const T = await import('/js/tu-vi.js');
      const cc = (x) => `${T.CAN[x.can]} ${T.CHI[x.chi]}`;
      return {
        tet2026: T.solarToLunar(17, 2, 2026),
        tet2027: T.lunarToSolar(1, 1, 2027),
        nhuan2025: T.solarToLunar(25, 7, 2025),
        ngay2000: cc(T.dayCanChi(T.jdFromDate(1, 1, 2000))),
        nam2026: cc(T.yearCanChi(2026)),
        napAm1990: T.napAm(6, 6).name,
        cungNam1990: T.cungPhi(1990, true).name,
        cungNu1990: T.cungPhi(1990, false).name,
        post: T.dailyPostText(17, 12, 2026),
        same: JSON.stringify(T.dailyFortune(3, 16, 12, 2026)) === JSON.stringify(T.dailyFortune(3, 16, 12, 2026)),
      };
    });
    expect(r.tet2026).toEqual({ day: 1, month: 1, year: 2026, leap: false });
    expect(r.tet2027).toEqual([6, 2, 2027]);
    expect(r.nhuan2025).toEqual({ day: 1, month: 6, year: 2025, leap: true });
    expect(r.ngay2000).toBe('Mậu Ngọ');
    expect(r.nam2026).toBe('Bính Ngọ');
    expect(r.napAm1990).toBe('Lộ Bàng Thổ');
    expect(r.cungNam1990).toBe('Khảm');
    expect(r.cungNu1990).toBe('Cấn');
    expect(r.post.match(/Tuổi /g)).toHaveLength(12);
    expect(r.post).toContain('9/11 năm Bính Ngọ');
    expect(r.same).toBe(true); // cùng ngày cùng tuổi → luôn cùng kết quả
  });

  test('mở mục Tử vi: 12 thẻ con giáp và xem theo ngày sinh', async ({ page }) => {
    const errors = await serveApp(page);
    await page.goto('/');
    await page.click('#dockTuvi');
    await expect(page.locator('#tuviSection .tv-card')).toHaveCount(12);
    await expect(page.locator('#bookGrid')).toBeHidden();
    await page.locator('.tv-card[data-chi="3"]').click();
    await expect(page.locator('.tv-card.open .tv-advice')).toHaveCount(4);
    await page.click('[data-step="1"]');
    await expect(page.locator('#tvDate')).not.toContainText('Hôm nay');

    await page.click('.tv-tabs [data-mode="ca-nhan"]');
    await page.selectOption('#tvForm select[name="d"]', '15');
    await page.selectOption('#tvForm select[name="m"]', '8');
    await page.selectOption('#tvForm select[name="y"]', '1990');
    await page.selectOption('#tvForm select[name="h"]', '6');
    await page.click('#tvForm button[type="submit"]');
    await expect(page.locator('#tvResult')).toContainText('Canh Ngọ');
    await expect(page.locator('#tvResult')).toContainText('Lộ Bàng Thổ');
    await expect(page.locator('#tvResult')).toContainText('25/6');

    await page.click('#dockHome');
    await expect(page.locator('#tuviSection')).toBeHidden();
    expect(realErrors(errors)).toEqual([]);
  });
});
