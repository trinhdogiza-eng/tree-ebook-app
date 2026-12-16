// Trang Tử vi & số đẹp (/tu-vi/): lịch âm, can chi, mệnh, chấm điểm số
const { test, expect } = require('@playwright/test');
const { serveApp } = require('../helpers');

test('đổi âm lịch, can chi, mệnh, cung đúng các mốc đã biết', async ({ page }) => {
  await serveApp(page);
  await page.goto('/tu-vi/index.html');
  const r = await page.evaluate(async () => {
    const am = await import('/tu-vi/lich-am.js');
    const t = await import('/tu-vi/tinh.js');
    return {
      tet2027: am.solarToLunar(6, 2, 2027), nhuan2023: am.solarToLunar(23, 7, 2023),
      a: t.xemTuoi(15, 8, 1984, 'nam'), truocTet: t.xemTuoi(20, 1, 1985, 'nu'), b: t.xemTuoi(10, 5, 2000, 'nam'),
      c: t.xemTuoi(1, 6, 2024, 'nu'),
      bien: t.tachBienSo('59-X1 123.45'), que: t.lapQue('1111').chinh.ten,
    };
  });
  expect(r.tet2027).toMatchObject({ day: 1, month: 1, year: 2027 });
  expect(r.nhuan2023).toMatchObject({ day: 6, month: 6, year: 2023 });
  expect([r.a.canChi, r.a.napAm, r.a.cung]).toEqual(['Giáp Tý', 'Hải Trung Kim', 'Đoài']);
  expect(r.truocTet.canChi).toBe('Giáp Tý');
  expect([r.b.canChi, r.b.cung]).toEqual(['Canh Thìn', 'Ly']);
  expect(r.c.napAm).toBe('Phú Đăng Hỏa');
  expect(r.bien).toEqual({ tinh: '59', seri: 'X1', so: '12345' });
  expect(r.que).toBe('Thuần Đoài');
});

test('chấm điểm số điện thoại và biển số từ đường dẫn, không lỗi', async ({ page }) => {
  const errors = await serveApp(page);
  await page.goto('/tu-vi/index.html?ns=1990-05-12&gt=nu&sdt=0912345678');
  await expect(page.locator('#kq-sdt .grade')).toBeVisible();
  await expect(page.locator('#kq-sdt')).toContainText('Hợp mệnh');
  await page.click('[data-tab=bien]');
  await page.fill('#bien', '51G-688.88');
  await page.click('#form-bien button');
  await expect(page.locator('#kq-bien')).toContainText('Tứ quý 8');
  await page.click('[data-tab=tuoi]');
  await expect(page.locator('#kq-tuoi .big')).toHaveText('Canh Ngọ');
  expect(errors).toEqual([]);
});

test('mục Tử vi trong app có nút dẫn sang trang số đẹp', async ({ page }) => {
  await serveApp(page);
  await page.goto('/');
  await page.click('#dockTuvi');
  const link = page.locator('#tvSoDep');
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', 'tu-vi/');
});

test('xông đất: Tết 2027, gợi ý tuổi, kiểm tra một người', async ({ page }) => {
  const errors = await serveApp(page);
  await page.goto('/tu-vi/index.html');
  const r = await page.evaluate(async () => {
    const x = await import('/tu-vi/xong-dat.js');
    const tet = x.ngayTet(2027);
    const g = x.goiYXongDat(1987, 2027);
    return { tet: tet[0], top: g[0], c: x.chamXongDat(1987, 1984, 2027), n: x.thongTinNam(2027).napAm, tamTai: x.chamXongDat(1987, 1999, 2027).tamTai };
  });
  expect([r.tet.d, r.tet.m, r.tet.canChi]).toEqual([6, 2, 'Bính Thìn']);
  expect(r.n).toBe('Thiên Hà Thủy');
  expect(r.top.diem).toBeGreaterThanOrEqual(r.c.diem);
  expect(r.tamTai).toBe(true); // Kỷ Mão 1999 phạm tam tai năm Mùi
  await page.goto('/tu-vi/index.html?ns=1987-05-08&gt=nam&xem=xongdat');
  await expect(page.locator('#kq-xongdat .xd')).toHaveCount(14);
  await page.fill('#khach', '1990');
  await page.click('#form-xongdat button');
  await expect(page.locator('#kq-khach .grade')).toBeVisible();
  expect(errors).toEqual([]);
});

test('lá số tử vi: an sao đúng mốc đã biết, có luận giải, không lỗi', async ({ page }) => {
  const errors = await serveApp(page);
  await page.goto('/tu-vi/index.html?ns=1987-05-08&gt=nam&gio=3&xem=laso');
  await expect(page.locator('.ls-grid .ls-o')).toHaveCount(12);
  const menh = page.locator('.ls-o.menh');
  await expect(menh).toContainText('THIÊN CƠ');
  await expect(menh).toContainText('THÁI ÂM');
  await expect(menh).toContainText('Triệt');
  // Hỏa Tinh theo sách Việt (âm nam, năm Mão, giờ Mão) ở Ngọ; Linh Tinh ở Sửu
  await expect(page.locator('.ls-o', { hasText: 'QUAN LỘC' })).toContainText('Hỏa Tinh');
  await expect(page.locator('.ls-o', { hasText: 'HUYNH ĐỆ' })).toContainText('Linh Tinh');
  await expect(page.locator('.ls-giua')).toContainText('Kim Tứ Cục');
  await expect(page.locator('.ls-giua')).toContainText('Văn Khúc');
  await expect(page.locator('.ls-cc')).toContainText('Cơ Nguyệt Đồng Lương');
  await expect(page.locator('.ls-cung')).toHaveCount(12);
  await expect(page.locator('.ls-dvl li.cur')).toContainText('34–43');
  await expect(page.locator('.ls-nam')).toContainText('Nô Bộc');
  expect(errors).toEqual([]);
});
