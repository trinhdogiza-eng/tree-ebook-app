// Giọng VieNeu (AI tiếng Việt chạy trong máy).
// - Luôn chạy: bộ phát âm sea-g2p (WebAssembly) ra đúng phoneme như bản Python; cài đặt giọng VieNeu hiển thị đúng.
// - Chỉ chạy khi có model trong máy (VIENEU_HF_DIR = thư mục chứa <repo>/<tệp> tải từ Hugging Face):
//   tạo giọng thật trong Web Worker và đọc sách bằng VieNeu.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { serveApp, realErrors, makeEpub, addBook, openFirstBook } = require('../helpers');
// Các thử nghiệm đọc to trên web đã tắt mặc định → bật lại để kiểm thử
test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem('treeExperiments', '1')); });

const HF_DIR = process.env.VIENEU_HF_DIR;

async function routeHf(page) {
  await page.route('https://huggingface.co/**', (route) => route.abort());
}
// Đưa model (đã tải về máy, ~230 MB) thẳng vào bộ nhớ đệm của app — như người dùng đã tải xong từ trước.
// (page.route không gửi nổi tệp 100 MB nên chép từng khúc 8 MB.)
async function preloadModel(page) {
  const files = {
    'pnnbao-ump/VieNeu-TTS-v3-Turbo': ['config.json', 'tokenizer.json', 'vieneu_v3_heads.npz', 'vieneu_prefill.onnx', 'vieneu_decode_step.onnx', 'vieneu_acoustic_cached.onnx', 'vieneu_backbone_shared.data'].map((f) => `onnx_int8/${f}`),
    'OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX': ['moss_audio_tokenizer_decode_full.onnx', 'moss_audio_tokenizer_decode_shared.data'],
  };
  for (const [repo, list] of Object.entries(files)) {
    for (const f of list) {
      const buf = fs.readFileSync(path.join(HF_DIR, repo, f));
      const url = `https://huggingface.co/${repo}/resolve/main/${f}`;
      await page.evaluate(() => { window.__parts = []; });
      for (let o = 0; o < buf.length; o += 8 << 20) {
        await page.evaluate((b64) => { const s = atob(b64); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); window.__parts.push(u); }, buf.subarray(o, o + (8 << 20)).toString('base64'));
      }
      await page.evaluate(async ({ url, n }) => {
        const c = await caches.open('vieneu-model-v1');
        await c.put(url, new Response(new Blob(window.__parts), { headers: { 'content-length': String(n) } }));
        window.__parts = null;
      }, { url, n: buf.length });
    }
  }
}

test('bộ phát âm WebAssembly ra phoneme giống bản Python', async ({ page }) => {
  const errors = await serveApp(page);
  await page.goto('/index.html');
  const out = await page.evaluate(async () => {
    const { default: init, SeaG2p } = await import('/vieneu/g2p/sea_g2p_wasm.js');
    await init({ module_or_path: '/vieneu/g2p/sea_g2p_wasm_bg.wasm' });
    const gz = await (await fetch('/vieneu/sea_g2p.bin.gz')).arrayBuffer();
    const dict = new Uint8Array(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const g = new SeaG2p(dict);
    return g.phonemize('Giá SP500 hôm nay là 4.200,5 điểm. Ngày 2/12/2026, tôi đọc sách lúc 9h30.', true);
  });
  // Kết quả của sea_g2p 0.11.0 (Python): SEAPipeline('vi').run(..., punc_norm=True)
  expect(out).toBe('zˈaːɜ ˈɛɜt̪ pˈe nˈam tʃˈam hˈom nˈaj lˌaː2 bˈoɜn ŋˈi2n hˈaːj tʃˈam fˈəɪ4 nˈam ɗˈiɛ4m. ŋˈa2j hˈaːj tˈaːɜŋ mˈyə2j hˈaːj nˈam hˈaːj ŋˈi2n xˌoŋ tʃˈam hˈaːj mˈyəj sˈaɜw, t̪ˈoj ɗˈɔ6k sˈe-ɜc lˌuɜc tʃˈiɜn zˈəː2 bˈaː mˈyəj fˈuɜt̪.');
  expect(realErrors(errors)).toEqual([]);
});

test('cài đặt: chọn bộ đọc VieNeu hiện danh sách giọng và tự nhận ngôn ngữ', async ({ page }) => {
  const errors = await serveApp(page);
  await routeHf(page);
  await page.goto('/');
  await addBook(page, await makeEpub({ chapters: 1, paras: 3 }));
  await openFirstBook(page);
  await page.click('#btnSettings');
  await page.click('.set-tabs [data-tab="voice"]');
  await expect(page.locator('.vn-only').first()).toBeHidden();
  await page.selectOption('#ttsEngineSel', 'vieneu');
  await expect(page.locator('#vnVoiceSel')).toBeVisible();
  await expect(page.locator('#vnVoiceSel option')).toHaveCount(25);
  await expect(page.locator('#vnVoiceSel')).toHaveValue('Hải Đăng');
  await page.selectOption('#vnVoiceSel', 'Trúc Ly');
  await page.selectOption('#vnAutoSel', '0');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('settings') || '{}'));
  expect(s.ttsEngine).toBe('vieneu');
  expect(s.vnVoice).toBe('Trúc Ly');
  expect(s.vnAutoLang).toBe(false);
  expect(realErrors(errors).filter((e) => !/VieNeu/.test(e))).toEqual([]);
});

test('máy thiếu bộ nhớ (iPhone): thử lại với mức bộ nhớ nhỏ hơn rồi tự đọc bằng giọng của máy', async ({ page }) => {
  const errors = await serveApp(page);
  await routeHf(page);
  // Worker giả: lần nào khởi động cũng báo lỗi bộ nhớ như Safari iPhone
  await page.route('**/vieneu/worker.js', (route) => route.fulfill({ contentType: 'text/javascript', body: `
    const bc = new BroadcastChannel('vn-probe');
    self.onmessage = ({ data }) => {
      if (data.type === 'load') { bc.postMessage(data.maxMB); self.postMessage({ type: 'error', msg: 'no available backend found. ERR: [wasm] RangeError: Out of memory' }); }
      else if (data.type === 'synth') self.postMessage({ type: 'error', id: data.id, msg: 'no available backend found. ERR: [wasm] RangeError: Out of memory' });
    };` }));
  await page.addInitScript(() => {
    window.__vnLoads = [];
    new BroadcastChannel('vn-probe').onmessage = (e) => window.__vnLoads.push(e.data);
    localStorage.setItem('settings', JSON.stringify({ ttsEngine: 'vieneu', vnAutoLang: false }));
  });
  await page.goto('/');
  await addBook(page, await makeEpub({ chapters: 1, paras: 3 }));
  await openFirstBook(page);
  await page.click('#btnSettings');
  await page.click('.set-tabs [data-tab="voice"]');
  await page.click('#vnPreview');
  await expect.poll(() => page.evaluate(() => window.__vnLoads)).toEqual([1024, 640]);
  await expect(page.locator('#toastMsg')).toContainText('đã chuyển sang giọng đọc của máy');
  await expect(page.locator('#vnState')).toContainText('không đủ bộ nhớ');
  expect(await page.evaluate(() => localStorage.getItem('vnBroken'))).toMatch(/^\d+$/);
  // Bấm đọc: dùng giọng của máy, không thử VieNeu nữa (trong bản app này)
  await page.click('#btnSettings');
  await page.click('#btnTts');
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__cur() === window.__dev)).toBe(true);
  expect(await page.evaluate(() => window.__vnLoads.length)).toBe(2);
  // (đọc bằng giọng của máy tô sáng câu trong khung sách — Chromium ghi cảnh báo về khung sandbox, không phải lỗi)
  expect(realErrors(errors).filter((e) => !/VieNeu|Out of memory|about:srcdoc/.test(e))).toEqual([]);
});

test.describe('với model thật', () => {
  test.skip(!HF_DIR, 'cần VIENEU_HF_DIR (model VieNeu tải về máy)');
  test.setTimeout(240_000);

  test('đọc sách bằng giọng VieNeu', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'chỉ cần chạy 1 lần');
    const errors = await serveApp(page);
    await routeHf(page);
    await page.goto('/');
    await preloadModel(page);
    await page.evaluate(() => localStorage.setItem('settings', JSON.stringify({ ...JSON.parse(localStorage.getItem('settings') || '{}'), ttsEngine: 'vieneu', vnVoice: 'Trúc Ly' })));
    await page.reload();
    const epub = await makeEpub({ title: 'Sách VieNeu', chapters: 1, texts: ['Xin chào bạn.', 'Hôm nay trời đẹp quá, chúng ta cùng đi dạo nhé.'] });
    await addBook(page, epub);
    await openFirstBook(page);
    // Model đã có trong máy → đọc bằng VieNeu ngay
    await page.click('#btnTts');
    await page.waitForFunction(() => window.__vn?.stats().count >= 1, null, { timeout: 200_000 });
    const st = await page.evaluate(() => window.__vn.stats());
    expect(await page.evaluate(() => window.__vn.cur() === window.__vn.speaker)).toBe(true);
    console.log('VieNeu:', st.count, 'câu,', st.audioSec.toFixed(1), 's âm thanh, tạo mất', (st.synthMs / 1000).toFixed(1), 's');
    expect(st.audioSec).toBeGreaterThan(0.3);
    expect(realErrors(errors)).toEqual([]);
  });
});
