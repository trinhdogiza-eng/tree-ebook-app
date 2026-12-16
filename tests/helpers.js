// Phục vụ app từ thư mục repo + thư viện CDN từ node_modules → kiểm thử không phụ thuộc mạng.
const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');

const ROOT = path.resolve(__dirname, '..');
const NM = path.join(__dirname, 'node_modules');
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
};

function fileResponse(file) {
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return { status: 404, body: 'not found' };
  return { status: 200, contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) };
}

async function serveApp(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === 'localhost') {
      const rel = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
      return route.fulfill(fileResponse(path.join(ROOT, rel)));
    }
    if (url.hostname === 'cdn.jsdelivr.net') {
      // /npm/<tên>@<phiên bản>/<đường dẫn>  →  node_modules/<tên>/<đường dẫn>
      const m = /^\/npm\/((?:@[^/]+\/)?[^@/]+)@[^/]+\/(.*)$/.exec(url.pathname);
      if (m) return route.fulfill(fileResponse(path.join(NM, m[1], m[2])));
    }
    // Font chữ Google (trang Tử vi): trả về rỗng, trang dùng font dự phòng
    if (url.hostname === 'fonts.googleapis.com') return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    if (url.hostname === 'fonts.gstatic.com') return route.fulfill({ status: 204, body: '' });
    // Google, Microsoft, foliate-js… : không cần cho các luồng được kiểm thử
    return route.abort();
  });
  return errors;
}

// Lỗi mạng do kiểm thử chặn dịch vụ ngoài thì bỏ qua
// epub.js 0.3.93 còn dùng sự kiện "unload" (Chrome đang bỏ) → chỉ là cảnh báo, ghi nhận để thay nền đọc sau
const IGNORED = [/ERR_FAILED/, /Failed to load resource/, /net::/, /unload is not allowed/];
const realErrors = (errs) => errs.filter((e) => !IGNORED.some((re) => re.test(e)));

// Tạo một tệp EPUB 3 chương, mỗi chương đủ dài để có nhiều trang
async function makeEpub({ title = 'Sách kiểm thử', chapters = 3, paras = 60, texts = null, lang = 'vi' } = {}) {
  const zip = new JSZip();
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file('META-INF/container.xml', `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`);
  const items = []; const spine = []; const nav = [];
  for (let c = 1; c <= chapters; c++) {
    const body = texts ? texts.map((t, p) => `<p id="c${c}p${p + 1}">${t}</p>`).join('\n') : Array.from({ length: paras }, (_, p) =>
      `<p id="c${c}p${p + 1}">Chương ${c}, đoạn ${p + 1}. Hôm nay trời đẹp, tôi ngồi đọc sách dưới gốc cây đa đầu làng. `
      + 'Gió thổi nhẹ qua những tán lá, mang theo mùi lúa chín thơm ngát khắp cánh đồng quê hương yêu dấu.</p>').join('\n');
    zip.file(`OEBPS/ch${c}.xhtml`, `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${lang}">
<head><title>Chương ${c}</title></head><body><h1>Chương ${c}</h1>
${body}</body></html>`);
    items.push(`<item id="ch${c}" href="ch${c}.xhtml" media-type="application/xhtml+xml"/>`);
    spine.push(`<itemref idref="ch${c}"/>`);
    nav.push(`<li><a href="ch${c}.xhtml">Chương ${c}</a></li>`);
  }
  zip.file('OEBPS/nav.xhtml', `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Mục lục</title></head>
<body><nav epub:type="toc"><ol>${nav.join('')}</ol></nav></body></html>`);
  zip.file('OEBPS/content.opf', `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">urn:uuid:tree-ebook-test-${title.length}</dc:identifier>
    <dc:title>${title}</dc:title><dc:creator>Tác giả Thử</dc:creator><dc:language>vi</dc:language>
    <meta property="dcterms:modified">2026-01-01T00:00:00Z</meta>
  </metadata>
  <manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>${items.join('')}</manifest>
  <spine>${spine.join('')}</spine>
</package>`);
  return zip.generateAsync({ type: 'nodebuffer', mimeType: 'application/epub+zip' });
}

// Mở app, thêm sách, trả về trang đã sẵn sàng ở thư viện
async function addBook(page, buf, name = 'sach-kiem-thu.epub') {
  await page.locator('#fileInput').setInputFiles({ name, mimeType: 'application/epub+zip', buffer: buf });
  await page.locator('#bookGrid .book').first().waitFor();
}

async function openFirstBook(page) {
  await page.locator('#bookGrid .book').first().click();
  await page.waitForFunction(() => window.__R?.rendition && window.__R.cfi, null, { timeout: 20_000 });
}

module.exports = { serveApp, realErrors, makeEpub, addBook, openFirstBook };
