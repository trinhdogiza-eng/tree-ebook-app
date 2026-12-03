// Giọng AI Piper (đọc tiếp khi khoá màn hình). Gói piper-tts-web tự tải thì không chờ ghi xong tệp vào OPFS →
// khởi động ngay sau khi tải đọc phải tệp rỗng, hoặc tắt app giữa chừng để lại tệp rỗng mà vẫn coi là "đã tải".
const { test, expect } = require('@playwright/test');
const { serveApp, realErrors } = require('../helpers');

const BASE = 'https://huggingface.co/diffusionstudio/piper-voices/resolve/main/vi/vi_VN/vais1000/medium/vi_VN-vais1000-medium.onnx';

test('tải giọng AI: chờ ghi xong tệp, tệp rỗng/thiếu không được coi là đã tải', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'chỉ cần chạy 1 lần');
  const errors = await serveApp(page);
  const model = Buffer.alloc(3 << 20, 7);
  await page.route('https://huggingface.co/**', (route) => {
    const u = route.request().url();
    if (u === BASE) return route.fulfill({ body: model, headers: { 'content-length': String(model.length) } });
    if (u === `${BASE}.json`) return route.fulfill({ json: { audio: { sample_rate: 22050 }, inference: { length_scale: 1 } } });
    return route.abort();
  });
  // Ngoại tuyến: thay gói Piper bằng mô-đun giả chỉ có bảng đường dẫn giọng (đủ cho phần tải/kiểm tra tệp)
  await page.route('https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/+esm', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `export const HF_BASE = 'https://huggingface.co/diffusionstudio/piper-voices/resolve/main';
      export const PATH_MAP = { 'vi_VN-vais1000-medium': 'vi/vi_VN/vais1000/medium/vi_VN-vais1000-medium.onnx' };`,
  }));
  await page.route('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/wasm/+esm', (route) => route.fulfill({ contentType: 'text/javascript', body: 'export default {};' }));
  await page.goto('/');
  const r = await page.evaluate(async () => {
    const m = await import('/js/read-aloud.js');
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('piper', { create: true });
    // Tệp rỗng do lần tải trước bị ngắt
    await dir.getFileHandle('vi_VN-vais1000-medium.onnx', { create: true });
    await dir.getFileHandle('vi_VN-vais1000-medium.onnx.json', { create: true });
    const before = await m.aiVoiceStored('vi_VN-vais1000-medium');
    const names = []; for await (const k of dir.keys()) names.push(k);
    await m.aiDownload('vi_VN-vais1000-medium');
    const size = (await (await dir.getFileHandle('vi_VN-vais1000-medium.onnx')).getFile()).size; // đọc ngay sau khi tải
    return { before, leftAfterCheck: names.length, size, after: await m.aiVoiceStored('vi_VN-vais1000-medium') };
  });
  expect(r).toEqual({ before: false, leftAfterCheck: 0, size: 3 << 20, after: true });
  expect(realErrors(errors)).toEqual([]);
});
