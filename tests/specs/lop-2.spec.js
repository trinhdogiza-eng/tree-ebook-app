// Trang ôn tập lớp 2 (/lop-2/): đáp án đúng, câu hỏi hợp lệ, làm bài được, báo cáo mảng yếu, nghe viết.
const { test, expect } = require('@playwright/test');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { serveApp } = require('../helpers');

const ROOT = path.resolve(__dirname, '..', '..');
const DEM = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười', 'mười một', 'mười hai', 'mười ba', 'mười bốn', 'mười lăm', 'mười sáu', 'mười bảy', 'mười tám', 'mười chín', 'hai mươi', 'hai mươi mốt', 'hai mươi hai', 'hai mươi ba', 'hai mươi tư', 'hai mươi lăm'];
const chuTran = (s) => s.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/\s+/g, ' ').trim();
const tinh = (s) => { // tính lại "a + b − c", độc lập với toan.js
  const x = s.replace(/ (kg|l)\b/g, '').split(' ').filter(Boolean); let r = Number(x[0]);
  for (let i = 1; i < x.length; i += 2) r += (x[i] === '+' ? 1 : -1) * Number(x[i + 1]);
  return r;
};

test('Toán và Tiếng Việt: mọi dạng câu hỏi hợp lệ, đáp án tính lại vẫn đúng', async () => {
  const { CHU_DE, deThi } = await import('../../lop-2/toan.js');
  const TV = await import('../../lop-2/tieng-viet.js');
  const { docSo, cham } = await import('../../lop-2/chung.js');
  DEM.forEach((s, n) => expect(docSo(n)).toBe(s));
  expect([docSo(41), docSo(54), docSo(75), docSo(90), docSo(100)]).toEqual(['bốn mươi mốt', 'năm mươi tư', 'bảy mươi lăm', 'chín mươi', 'một trăm']);

  // Hơn 20.000 câu: so bằng assert cho nhanh
  let tinhLai = 0; const bang = assert.strictEqual;
  const kiem = (c) => {
    const q = chuTran(c.q); const o = `${q} ${JSON.stringify(c.opts?.map(chuTran))} => ${c.a}`;
    assert.ok(c.vi, o); assert.doesNotMatch(`${c.q}${c.vi}${c.opts || ''}`, /undefined|NaN/, o);
    if (c.opts) bang(new Set(c.opts).size, c.opts.length, o);
    if (c.t === 'mc') { assert.ok(c.a >= 0 && c.opts.length > 1, o); }
    if (c.t === 'so') { bang(Number.isInteger(c.a) && c.a >= 0 && c.a <= 100, true, o); assert.ok(cham(c, String(c.a)) && !cham(c, String(c.a + 1)), o); }
    if (c.t === 'nhieu') bang(c.a.every((x) => x >= 0), true, o);
    if (c.t === 'xep') for (const d of c.a) { let r = d; for (const x of [...c.opts].sort((a, b) => b.length - a.length)) { assert.ok(r.includes(x), o); r = r.replace(x, ''); } bang(r.trim(), '', o); }
    // Tính lại từ chữ trong câu hỏi
    const dt = /class="dat-tinh"[^>]*aria-label="([^"]+)"/.exec(c.hinh || '')?.[1]; let m;
    const P = '\\d+(?: (?:kg|l))?(?: [+−] \\d+(?: (?:kg|l))?)+';
    if (dt) { bang(c.a, tinh(dt), `${dt} ${o}`); tinhLai += 1; }
    else if ((m = new RegExp(`^(${P}) = \\?`).exec(q))) { bang(c.a, tinh(m[1]), o); tinhLai += 1; }
    else if ((m = /(\d+) \+ \? = (\d+)/.exec(q))) { bang(c.a, m[2] - m[1], o); tinhLai += 1; }
    else if ((m = /Chọn dấu đúng: (.+) … (\d+)$/.exec(q))) { const a = tinh(m[1]); bang(chuTran(c.opts[c.a]), a > m[2] ? '>' : a < m[2] ? '<' : '=', o); tinhLai += 1; }
    else if ((m = /kết quả bằng (\d+)\?/.exec(q))) { bang(c.opts.map((x) => tinh(x) === +m[1]).filter(Boolean).length, 1, o); bang(tinh(c.opts[c.a]), +m[1], o); tinhLai += 1; }
    else if ((m = /Bạn Nam tính: (.+) = (\d+)\./.exec(q))) { bang(c.opts[c.a], tinh(m[1]) === +m[2] ? 'Đúng' : 'Sai', o); tinhLai += 1; }
    // Mọi phép tính viết trong lời giải và lựa chọn đều phải đúng
    if (!/Bạn Nam/.test(q)) for (const s of [c.vi, ...(c.opts || [])]) for (const x of chuTran(s).matchAll(/(\d+(?: [+−] \d+)+) = (\d+)/g)) bang(tinh(x[1]), +x[2], `${s} | ${o}`);
    // Lịch: tra lại bằng Date
    if ((m = /^Ngày (\d+) tháng (\d+) là/.exec(q))) { const t = new Date(+m[2] === 1 ? 2027 : 2026, m[2] - 1, +m[1]).getDay(); bang(c.opts[c.a], ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][t], o); tinhLai += 1; }
  };
  for (const c of [...CHU_DE, ...TV.CHU_DE].filter((x) => x.dang)) for (const f of c.dang) for (let i = 0; i < 300; i++) kiem(f());
  TV.BAI_DOC.forEach((_, i) => TV.cauDoc(i).forEach(kiem));
  for (let i = 0; i < 40; i++) for (const de of [deThi(), TV.deThi()]) { expect(de).toHaveLength(10); expect(de.every((c) => c.cd)).toBe(true); }
  expect(tinhLai).toBeGreaterThan(6000);
});

test('báo cáo: xếp loại theo 20 câu gần nhất, mảng yếu nhất lên đầu, bản chữ để gửi', async () => {
  const B = await import('../../lop-2/bao-cao.js');
  const d = B.doc(); d.ten = 'Bé Na';
  const c = { t: 'so', q: '<b>7 + 5 = ?</b>', a: 12, vi: '' };
  const lam = (cd, ds) => ds.forEach((x) => B.ghiCau(d, 'toan', cd, c, x ? '12' : '11', x));
  lam('pv100', [0, 0, 0, 1, 0]); lam('lv', [1, 1, 1, 0, 0]); lam('pv20', [1, 1, 1, 1, 1]); lam('so', [0, 0]);
  lam('hp', [...Array(20).fill(0), ...Array(20).fill(1)]);
  expect(B.canOn(d).map((x) => [x.id, x.muc])).toEqual([['pv100', 'yeu'], ['lv', 'can']]);
  expect(d.kq['toan-hp']).toHaveLength(20);
  const s = B.vanBan(d, new Date(2026, 11, 25));
  expect(s).toContain('của Bé Na (25/12/2026)');
  expect(s).toContain('Toán, Cộng, trừ trong phạm vi 100: đúng 1/5 câu gần đây (còn yếu)');
  expect(d.sai['toan-pv100'][0]).toEqual({ q: '7 + 5 = ?', tl: '11', a: '12' });
});

test('nghe viết: đủ tệp âm thanh cho mọi bài và mọi cụm', async () => {
  const { BAI } = await import('../../lop-2/nghe-viet.js');
  for (const b of BAI) for (const f of [b.id, ...b.cum.map((_, i) => `${b.id}-${i + 1}`)]) expect(fs.statSync(path.join(ROOT, 'lop-2/am-thanh', `${f}.mp3`)).size, f).toBeGreaterThan(1500);
});

// Bấm trả lời câu đang hiện, bất kể dạng nào
async function traLoi(page) {
  if (await page.locator('.phim').count()) { await page.click('.phim [data-p="1"]'); await page.click('#tiep'); }
  else if (await page.locator('.kho').count()) { while (await page.locator('.kho button:not(:disabled)').count()) await page.locator('.kho button:not(:disabled)').first().click(); await page.click('#tiep'); }
  else if (await page.locator('.lc.nhieu').count()) { await page.locator('.lc button').first().click(); await page.click('#tiep'); }
  else await page.locator('.lc button').first().click();
}
const vuaManHinh = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('làm hết một lượt ở mọi mảng, có kết quả và vào báo cáo', async ({ page }) => {
  const errors = await serveApp(page);
  await page.goto('/lop-2/index.html');
  expect(await vuaManHinh(page), 'trang đầu tràn ngang').toBeLessThanOrEqual(0);
  await page.fill('#ten', '<b>Na</b>');
  const { CHU_DE } = await import('../../lop-2/toan.js'); const TV = await import('../../lop-2/tieng-viet.js');
  for (const [mon, cd] of [['toan', CHU_DE], ['tv', TV.CHU_DE]]) for (const c of cd.filter((x) => !x.rieng)) {
    await page.goto(`/lop-2/index.html#/${mon}/${c.id}`);
    const n = c.id === 'doc' ? 4 : 10;
    for (let i = 0; i < n; i++) {
      await expect(page.locator('.dem')).toHaveText(`Câu ${i + 1}/${n}`);
      expect(await vuaManHinh(page), `${c.id} tràn ngang`).toBeLessThanOrEqual(0);
      await traLoi(page);
      await expect(page.locator('.duoi')).toHaveClass(/dung|sai/);
      await page.click('#tiep');
    }
    await expect(page.locator('.diem-do')).toContainText(`/${n}`);
    await expect(page.locator('.kq h2')).toContainText('<b>Na</b>!');
  }
  await page.goto('/lop-2/index.html#/bao-cao');
  await expect(page.locator('.thanh > li:not(.chua):not(.it)')).toHaveCount(14);
  expect(await vuaManHinh(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('đề tổng hợp: không báo đúng sai giữa chừng, nộp bài mới có điểm', async ({ page }) => {
  const errors = await serveApp(page);
  await page.goto('/lop-2/index.html#/toan/de');
  for (let i = 0; i < 10; i++) {
    await expect(page.locator('.dem')).toHaveText(`Câu ${i + 1}/10`);
    await traLoi(page);
    if (await page.locator('.lc:not(.nhieu)').count() && await page.locator('.dem', { hasText: `Câu ${i + 1}/` }).count()) await page.click('#tiep');
  }
  await expect(page.locator('.diem-do')).toContainText('/10');
  await page.click('a:has-text("Chọn mảng khác")');
  await expect(page.locator('.cao')).toBeVisible();
  expect(errors).toEqual([]);
});

test('nghe viết: đi hết 4 bước, có ảnh, chấm chữ sai và vào báo cáo', async ({ page }) => {
  const errors = await serveApp(page);
  await page.goto('/lop-2/index.html#/nghe-viet/vuon-cua-ba');
  await page.click('#toi');
  for (let i = 1; i <= 10; i++) { await expect(page.locator('.cum')).toHaveText(`Cụm ${i}/10`); await page.click('#toi'); }
  await page.setInputFiles('#anh', path.join(ROOT, 'icons/icon-192.png'));
  await expect.poll(() => page.locator('.anh img').evaluate((x) => x.naturalWidth)).toBe(192);
  await page.locator('.mau button', { hasText: 'trồng' }).click();
  await page.locator('.mau button', { hasText: 'giàn' }).click();
  await expect(page.locator('.dem-loi')).toHaveText('Sai 2 chữ');
  await page.click('#toi');
  await expect(page.locator('.diem-do')).toHaveText('9/10');
  await page.goto('/lop-2/index.html#/bao-cao');
  await expect(page.locator('.bc')).toContainText('Chữ sai: trồng, giàn');
  expect(errors).toEqual([]);
});

test('AI chấm ảnh: nhập mã, đánh dấu sẵn chữ sai và chữ chưa rõ, sai mã thì hỏi lại', async ({ page }) => {
  const { BAI } = await import('../../lop-2/nghe-viet.js');
  const mau = BAI.find((b) => b.id === 'vuon-cua-ba').loi.split(' ').map((c) => c.replace(/[.,]/g, ''));
  const kTrong = mau.indexOf('trồng'); const kGian = mau.indexOf('giàn');
  const errors = await serveApp(page);
  const nguon = fs.readFileSync(path.join(ROOT, 'lop-2/cham-anh.js'), 'utf8').replace(/MAY_CHU = '[^']*'/, "MAY_CHU = 'https://cham.thu/'");
  await page.route('**/lop-2/cham-anh.js', (r) => r.fulfill({ contentType: 'text/javascript', body: nguon }));
  const gui = [];
  await page.route('https://cham.thu/', (r) => {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, X-Ma' };
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    gui.push({ ma: r.request().headers()['x-ma'], ...r.request().postDataJSON() });
    if (gui.at(-1).ma !== 'dung-ma') return r.fulfill({ status: 401, headers: cors, json: { loi: 'ma' } });
    const chu = mau.map((viet) => ({ viet, ro: true })); chu[kTrong].viet = '<b>chồng'; chu[kGian] = { viet: '', ro: false };
    return r.fulfill({ headers: cors, json: { doc_duoc: true, chu } });
  });
  await page.goto('/lop-2/index.html#/nghe-viet/vuon-cua-ba');
  await page.click('#toi'); for (let i = 0; i < 10; i++) await page.click('#toi');
  await page.setInputFiles('#anh', path.join(ROOT, 'icons/icon-192.png'));
  await page.fill('#ma', 'sai-ma'); await page.click('#nho');
  await expect(page.locator('.ai .bao-loi')).toContainText('Mã gia đình chưa đúng');
  await page.fill('#ma', 'dung-ma'); await page.click('#nho');
  await expect(page.locator('.xong-ai')).toContainText('AI thấy 1 chữ sai');
  expect(gui[1].bai).toBe('vuon-cua-ba'); expect(gui[1].anh.startsWith('/9j/')).toBe(true);
  await expect(page.locator(`[data-k="${kTrong}"]`)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(`[data-k="${kTrong}"] small`)).toHaveText('em viết: <b>chồng');
  await expect(page.locator('.mau .ngo')).toHaveCount(1);
  expect(await vuaManHinh(page)).toBeLessThanOrEqual(0);
  await page.locator('.mau .ngo').click();
  await expect(page.locator('.dem-loi')).toHaveText('Sai 2 chữ');
  await page.click('#toi');
  await expect(page.locator('.diem-do')).toHaveText('9/10');
  await expect(page.locator('.chu-sai')).toHaveText('trồnggiàn');
  expect(errors.filter((e) => !/401/.test(e))).toEqual([]);
});

test('AI chấm ảnh: so chữ và máy chủ chặn yêu cầu lạ', async () => {
  const { soChu } = await import('../../lop-2/cham-anh.js');
  const so = (a, viet, ro = true) => soChu(a, { viet, ro });
  expect([so('trồng,', 'trồng'), so('hòa', 'hoà'), so('nghỉ', 'nghỉ'.normalize('NFD'))]).toEqual(['dung', 'dung', 'dung']);
  expect([so('trồng', 'chồng'), so('nghỉ', 'nghĩ'), so('trồng', ''), so('lá', 'la')]).toEqual(['sai', 'sai', 'sai', 'sai']);
  expect([so('Vườn', 'vườn'), so('trồng', 'chồng', false)]).toEqual(['ngo', 'ngo']);

  const { xuLy } = await import('../../may-chu/cham-chinh-ta/src/cham.js');
  let goi = []; let dap = { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ doc_duoc: true, chu: [{ so: 0, viet: 'x', ro: true }, { so: 999, viet: 'y', ro: true }] }) }] };
  const client = { beta: { messages: { create: async (x) => { goi.push(x); if (dap instanceof Error) throw dap; return dap; } } } };
  const chay = async ({ ma = 'bi-mat', nguon = 'https://app.dvt-treebook.com', than = { bai: 'vuon-cua-ba', anh: '/9j/AAAA' }, con = true, env = {} } = {}) => {
    const r = await xuLy(new Request('https://x/', { method: 'POST', headers: { Origin: nguon, 'X-Ma': ma }, body: JSON.stringify(than) }), { MA_GIA_DINH: 'bi-mat', GIOI_HAN: { limit: async () => ({ success: con }) }, ...env }, client);
    return [r.status, await r.json()];
  };
  expect((await chay({ ma: 'x' }))[0]).toBe(401); expect((await chay({ ma: '', env: { MA_GIA_DINH: '' } }))[0]).toBe(401);
  expect((await chay({ nguon: 'https://la.com' }))[0]).toBe(403); expect((await chay({ con: false }))[0]).toBe(429);
  expect((await chay({ than: { bai: 'khac', anh: '/9j/' } }))[0]).toBe(400); expect((await chay({ than: { bai: 'vuon-cua-ba', anh: 'iVBOR' } }))[0]).toBe(400);
  expect((await chay({ than: { bai: 'vuon-cua-ba', anh: `/9j/${'A'.repeat(2e6)}` } }))[0]).toBe(413);
  expect(goi).toHaveLength(0);
  const [ma, kq] = await chay(); const { BAI } = await import('../../lop-2/nghe-viet.js');
  expect(ma).toBe(200); expect(kq.chu).toHaveLength(BAI.find((b) => b.id === 'vuon-cua-ba').loi.split(' ').length);
  expect(kq.chu.slice(0, 2)).toEqual([{ viet: 'x', ro: true }, { viet: '', ro: false }]);
  for (const d of [{ stop_reason: 'refusal', content: [] }, { stop_reason: 'end_turn', content: [{ type: 'text', text: '{' }] }, Object.assign(new Error('x'), { status: 500 })]) { dap = d; expect((await chay())[0]).toBe(502); }
});
