// Ghi lại lỗi của app (và đếm lượt dùng nếu bật) để biết người đọc gặp sự cố gì.
//  - Luôn bật: lỗi JavaScript được lưu trên máy (tối đa 30 lỗi gần nhất) → người dùng bấm "Nhật ký lỗi" để sao chép gửi.
//  - Gửi lỗi về Sentry: chỉ khi điền cloudConfig.sentryDsn.
//  - Đếm lượt dùng (GoatCounter, không cookie, không lưu dữ liệu cá nhân): chỉ khi điền cloudConfig.goatcounterCode.
// Không bao giờ gửi tên sách, nội dung sách, email hay mã tài khoản.

const KEY = 'errLog';
const MAX = 30;
let ctx = { version: '', build: 0 };
let dsn = null;
const sentOnce = new Set();

function readLog() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } }
function writeLog(list) { try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX))); } catch { /* đầy bộ nhớ: bỏ qua */ } }

// Bỏ thông tin riêng tư có thể lọt vào thông báo lỗi (token, email, mã tệp Drive dài)
function scrub(s) {
  return String(s || '')
    .replace(/(access_token|token|key|code)=[^&\s"']+/gi, '$1=…')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '…@…')
    .replace(/\b[A-Za-z0-9_-]{28,}\b/g, '…')
    .slice(0, 2000);
}

function parseDsn(s) {
  const m = /^https:\/\/([^@]+)@([^/]+)\/(\d+)$/.exec(s || '');
  return m ? { key: m[1], host: m[2], project: m[3] } : null;
}

function sendSentry(entry) {
  if (!dsn || !navigator.onLine || location.hostname === 'localhost') return; // máy thử nghiệm: không gửi
  const sig = `${entry.msg}|${entry.src}`;
  if (sentOnce.has(sig) || sentOnce.size > 20) return; // mỗi lỗi chỉ gửi 1 lần mỗi phiên, tối đa 20
  sentOnce.add(sig);
  const id = crypto.randomUUID().replace(/-/g, '');
  const event = {
    event_id: id, timestamp: entry.t / 1000, platform: 'javascript', level: 'error',
    release: `tree-ebook@${ctx.version}+${ctx.build}`,
    tags: { where: entry.where || '' },
    exception: { values: [{ type: entry.type || 'Error', value: entry.msg, stacktrace: undefined }] },
    extra: { stack: entry.stack, src: entry.src },
    request: { url: location.origin + location.pathname, headers: { 'User-Agent': navigator.userAgent } },
  };
  const body = `${JSON.stringify({ event_id: id, sent_at: new Date().toISOString() })}\n${JSON.stringify({ type: 'event' })}\n${JSON.stringify(event)}`;
  const url = `https://${dsn.host}/api/${dsn.project}/envelope/?sentry_key=${dsn.key}&sentry_version=7`;
  fetch(url, { method: 'POST', body, keepalive: true, mode: 'no-cors' }).catch(() => {});
}

export function logError(err, where = '') {
  const e = err instanceof Error ? err : null;
  const entry = {
    t: Date.now(), v: `${ctx.version}+${ctx.build}`, where,
    type: e?.name || 'Error',
    msg: scrub(e ? e.message : (err?.message || err)),
    stack: scrub(e?.stack || '').split('\n').slice(0, 8).join('\n'),
    src: scrub(err?.src || ''),
  };
  const list = readLog();
  const last = list[list.length - 1];
  if (last && last.msg === entry.msg && last.where === entry.where) { last.n = (last.n || 1) + 1; last.t = entry.t; }
  else list.push(entry);
  writeLog(list);
  sendSentry(entry);
}

export function errorLog() { return readLog(); }
export function clearErrorLog() { writeLog([]); }

// Văn bản để người dùng dán vào tin nhắn báo lỗi
export function errorReport() {
  const list = readLog();
  const head = `Tree Ebook ${ctx.version} (bản ${ctx.build}) · ${navigator.userAgent} · màn hình ${screen.width}x${screen.height}`;
  if (!list.length) return `${head}\nChưa ghi nhận lỗi nào.`;
  return [head, ...list.map((x) => `[${new Date(x.t).toLocaleString('vi-VN')}] ${x.v} ${x.where ? `(${x.where}) ` : ''}${x.type}: ${x.msg}${x.n > 1 ? ` ×${x.n}` : ''}${x.src ? `\n  tại ${x.src}` : ''}${x.stack ? `\n  ${x.stack.replace(/\n/g, '\n  ')}` : ''}`)].join('\n');
}

// Đếm sự kiện ẩn danh (vd. 'mo-sach/epub'). Không truyền tên sách hay dữ liệu cá nhân vào đây.
export function track(name) {
  try { window.goatcounter?.count?.({ path: `su-kien/${name}`, title: name, event: true }); } catch { /* bỏ qua */ }
}

export function initTelemetry({ version, build, sentryDsn = '', goatcounterCode = '' }) {
  ctx = { version, build };
  dsn = parseDsn(sentryDsn);
  window.addEventListener('error', (ev) => {
    // Lỗi tải ảnh/script (không có ev.error) của trang sách thì bỏ qua; lỗi trong mã app thì ghi lại
    if (!ev.error && !ev.message) return;
    logError(ev.error || { message: ev.message, src: `${ev.filename || ''}:${ev.lineno || 0}:${ev.colno || 0}` }, 'window');
  });
  window.addEventListener('unhandledrejection', (ev) => {
    const r = ev.reason;
    if (r?.name === 'AbortError') return; // huỷ tải/huỷ đọc to: không phải lỗi
    logError(r instanceof Error ? r : { message: typeof r === 'string' ? r : JSON.stringify(r)?.slice(0, 300) }, 'promise');
  });
  if (/^[a-z0-9-]{2,50}$/.test(goatcounterCode) && location.hostname !== 'localhost') {
    window.goatcounter = { no_onload: false, allow_local: false };
    const s = document.createElement('script');
    s.async = true;
    s.dataset.goatcounter = `https://${goatcounterCode}.goatcounter.com/count`;
    s.src = 'https://gc.zgo.at/count.js';
    document.head.appendChild(s);
  }
}
