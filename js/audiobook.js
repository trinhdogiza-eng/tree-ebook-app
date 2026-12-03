// Sách nói làm sẵn (giọng VieNeu tạo trên máy tính bằng tools/sach-noi/sach_noi.py, lưu trên Google Drive).
// Phát bằng 1 thẻ <audio> với tệp âm thanh thật cho từng chương + Media Session → Android và iPhone đều phát tiếp
// khi khoá màn hình (như nghe podcast), không phải tạo giọng trong máy nên không ngắt quãng.
//
// Thư mục sách nói (để "Ai có link đều xem được"):
//   <thư mục gốc>/<Tên sách> [<mã sách>]/sach-noi.json + c0012.mp3 …
// sach-noi.json: { version, bookId, title, voice, chapters: [{ index, href, file, dur, sents: [{ text, t, e, para? }] }] }
import * as sync from './sync.js';

const CACHE = 'tree-sach-noi-v1';
const KEEP_AHEAD = 4;          // số chương tải sẵn phía trước (để chuyển chương khi khoá màn hình không cần mạng)
const LIST_TTL = 10 * 60 * 1000;

let rootList = null;           // { at, rootId, files }
const books = new Map();       // bookId → { folderId, files: Map(name → id), manifest } | null

const keyFor = (bookId, name) => `https://tree-sach-noi.local/${bookId}/${name}`;

async function cacheGet(bookId, name) {
  try { const c = await caches.open(CACHE); return await c.match(keyFor(bookId, name)); } catch { return null; }
}
async function cachePut(bookId, name, resp) {
  try { const c = await caches.open(CACHE); await c.put(keyFor(bookId, name), resp); } catch { /* hết chỗ / không hỗ trợ */ }
}

export function folderIdFrom(s) {
  s = String(s || '').trim();
  const m = s.match(/folders\/([\w-]{10,})/) || s.match(/[?&]id=([\w-]{10,})/) || s.match(/^([\w-]{10,})$/);
  return m ? m[1] : '';
}

// Tìm sách nói của 1 cuốn. Trả về manifest hoặc null. Không có mạng thì dùng bản đã lưu trong máy.
export async function findAudiobook(bookId, { rootId, apiKey, fresh = false } = {}) {
  if (!bookId) return null;
  if (!fresh && books.has(bookId)) return books.get(bookId)?.manifest || null;
  let entry = null;
  try {
    if (rootId && apiKey) {
      if (fresh || !rootList || rootList.rootId !== rootId || Date.now() - rootList.at > LIST_TTL) {
        rootList = { at: Date.now(), rootId, files: await sync.listPublic(rootId, apiKey) };
      }
      const folder = rootList.files.find((f) => f.mimeType === 'application/vnd.google-apps.folder' && f.name.includes(`[${bookId}]`));
      if (folder) {
        const files = new Map((await sync.listPublic(folder.id, apiKey)).map((f) => [f.name, f.id]));
        const mid = files.get('sach-noi.json');
        if (mid) {
          const buf = await sync.downloadPublic(mid, apiKey);
          const manifest = JSON.parse(new TextDecoder().decode(buf));
          await cachePut(bookId, 'sach-noi.json', new Response(buf, { headers: { 'Content-Type': 'application/json' } }));
          await cachePut(bookId, 'files.json', new Response(JSON.stringify([...files])));
          entry = { folderId: folder.id, files, manifest };
        }
      }
    }
  } catch (e) {
    console.warn('Sách nói:', e);
  }
  if (!entry) { // không có mạng / chưa cấu hình: dùng bản đã lưu
    const m = await cacheGet(bookId, 'sach-noi.json');
    const f = await cacheGet(bookId, 'files.json');
    if (m) entry = { folderId: null, files: new Map(f ? await f.json() : []), manifest: await m.json() };
  }
  // Các chương app tự tạo trong máy (chế độ "Tạo sách nói") — gộp vào, chương có trên Drive được ưu tiên
  const local = await localManifest(bookId);
  if (local?.chapters?.length) {
    if (!entry) entry = { folderId: null, files: new Map(), manifest: { ...local, chapters: [] } };
    const have = new Set(entry.manifest.chapters.map((c) => c.index));
    entry.manifest.chapters = [...entry.manifest.chapters, ...local.chapters.filter((c) => !have.has(c.index))]
      .sort((a, b) => a.index - b.index);
  }
  if (entry?.manifest && !entry.manifest.chapters?.length) entry = null;
  books.set(bookId, entry);
  return entry?.manifest || null;
}

/* ---------- Chương do app tự tạo trong máy (lưu trong bộ nhớ đệm, không bị xoá khi nghe) ---------- */
export async function localManifest(bookId) {
  const r = await cacheGet(bookId, 'local/sach-noi.json');
  try { return r ? await r.json() : null; } catch { return null; }
}
export async function saveLocalChapter(bookId, meta, ch, blob) {
  const m = (await localManifest(bookId)) || { version: 1, bookId, title: meta.title || '', voice: meta.voice, format: 'mp3', chapters: [] };
  m.voice = meta.voice;
  m.chapters = [...m.chapters.filter((c) => c.index !== ch.index), { ...ch, local: true }].sort((a, b) => a.index - b.index);
  m.updatedAt = Date.now();
  await cachePut(bookId, `local/${ch.file}`, new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } }));
  await cachePut(bookId, 'local/sach-noi.json', new Response(JSON.stringify(m), { headers: { 'Content-Type': 'application/json' } }));
  // Cập nhật bản đang dùng
  const e = books.get(bookId);
  if (e) {
    if (!e.manifest.chapters.some((c) => c.index === ch.index)) e.manifest.chapters = [...e.manifest.chapters, { ...ch, local: true }].sort((a, b) => a.index - b.index);
  } else books.set(bookId, { folderId: null, files: new Map(), manifest: { ...m } });
  return books.get(bookId).manifest;
}
// Xoá các chương tự tạo nằm trước chương minIndex (đã nghe qua) — giữ máy nhẹ
export async function pruneLocal(bookId, minIndex) {
  const m = await localManifest(bookId);
  if (!m) return;
  const drop = m.chapters.filter((c) => c.index < minIndex);
  if (!drop.length) return;
  try {
    const c = await caches.open(CACHE);
    for (const ch of drop) await c.delete(keyFor(bookId, `local/${ch.file}`));
  } catch { /* bỏ qua */ }
  m.chapters = m.chapters.filter((c) => c.index >= minIndex);
  await cachePut(bookId, 'local/sach-noi.json', new Response(JSON.stringify(m), { headers: { 'Content-Type': 'application/json' } }));
  const e = books.get(bookId);
  if (e) e.manifest.chapters = e.manifest.chapters.filter((c) => !(c.local && c.index < minIndex));
}
export async function localChapterBlob(bookId, file) {
  const r = await cacheGet(bookId, `local/${file}`);
  return r ? r.blob() : null;
}
export async function deleteLocal(bookId) {
  try {
    const c = await caches.open(CACHE);
    for (const req of await c.keys()) if (new URL(req.url).pathname.startsWith(`/${bookId}/local/`)) await c.delete(req);
  } catch { /* bỏ qua */ }
  books.delete(bookId);
}

export function chapterOf(bookId, sectionIndex) {
  return books.get(bookId)?.manifest?.chapters.find((c) => c.index === sectionIndex) || null;
}
export function nextChapter(bookId, sectionIndex) {
  return books.get(bookId)?.manifest?.chapters.find((c) => c.index > sectionIndex) || null;
}

const inflight = new Map();
// Tệp âm thanh của 1 chương (tải từ Drive lần đầu rồi giữ trong máy) → Blob
export function chapterBlob(bookId, ch, apiKey) {
  const k = `${bookId}/${ch.file}`;
  if (inflight.has(k)) return inflight.get(k);
  const p = (async () => {
    let r = await cacheGet(bookId, ch.local ? `local/${ch.file}` : ch.file);
    if (!r) {
      if (ch.local) throw new Error('Không thấy tệp âm thanh đã tạo trong máy');
      const id = books.get(bookId)?.files.get(ch.file);
      if (!id || !apiKey) throw new Error('Chưa tải chương này về máy và đang không có mạng');
      const buf = await sync.downloadPublic(id, apiKey);
      await cachePut(bookId, ch.file, new Response(buf, { headers: { 'Content-Type': 'audio/mpeg' } }));
      return new Blob([buf], { type: 'audio/mpeg' });
    }
    return r.blob();
  })().finally(() => inflight.delete(k));
  inflight.set(k, p);
  return p;
}

// Tải sẵn vài chương sau chương đang nghe; xoá các chương đã nghe xa (giữ máy nhẹ)
export async function prefetchAround(bookId, sectionIndex, apiKey) {
  const m = books.get(bookId)?.manifest;
  if (!m) return;
  const list = m.chapters;
  const i = list.findIndex((c) => c.index >= sectionIndex);
  if (i < 0) return;
  const keep = new Set(list.slice(Math.max(0, i - 1), i + 1 + KEEP_AHEAD).filter((c) => !c.local).map((c) => c.file));
  try {
    const c = await caches.open(CACHE);
    for (const req of await c.keys()) {
      const parts = new URL(req.url).pathname.split('/');
      if (parts[1] === bookId && parts[2].endsWith('.mp3') && !keep.has(parts[2])) await c.delete(req);
    }
  } catch { /* bỏ qua */ }
  for (const ch of list.slice(i + 1, i + 1 + KEEP_AHEAD)) {
    if (ch.local) continue;
    try { await chapterBlob(bookId, ch, apiKey); } catch { break; }
  }
}

export async function clearAll() { try { await caches.delete(CACHE); } catch { /* bỏ qua */ } books.clear(); rootList = null; }

// 0,2 giây im lặng — phát ngay lúc bấm nút để trình duyệt (nhất là iPhone) cho phép thẻ audio này phát tiếp về sau
let silent = null;
function silentWav() {
  if (silent) return silent;
  const n = 1600, b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer);
  const w = (o, str) => { for (let i = 0; i < str.length; i++) b[o + i] = str.charCodeAt(i); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true);
  v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  silent = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  return silent;
}

const norm = (s) => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim();

/* ================= Bộ phát sách nói ================= */
// Cùng giao diện với các bộ đọc khác (start(provider), pause, resume, stop, refresh, state, current, nowSeg, pendingSegs)
// để đổi qua lại bằng handoff(). opts thêm:
//   getBookId(), getApiKey(), chapterSegs(sectionIndex) → Promise<[seg]> (các câu của chương trong sách, để tô sáng),
//   restProvider(sectionIndex, afterText) → provider đọc tiếp bằng bộ đọc khác, onMissing(provider) khi hết chương có âm thanh
export class AudiobookSpeaker {
  constructor(opts) {
    Object.assign(this, opts);
    this.state = 'idle';
    this.current = null;
    this.gen = 0;
    this.audio = null;
  }

  el() {
    if (this.audio) return this.audio;
    const a = new Audio();
    a.preload = 'auto';
    a.setAttribute('playsinline', '');
    a.ontimeupdate = () => this.tick();
    a.onended = () => this.chapterEnded();
    a.onerror = () => { if (this.state === 'playing' && a.src) console.warn('Sách nói: lỗi phát', a.error); };
    a.onpause = () => { if (this.state === 'playing' && !this.switching && !a.ended) { this.state = 'paused'; this.emit(); } };
    a.onplay = () => { if (this.state === 'paused') { this.state = 'playing'; this.emit(); } };
    this.audio = a;
    return a;
  }

  async start(provider) {
    this.stop(true);
    const gen = ++this.gen;
    this.state = 'playing';
    const a = this.el();
    // Mở khoá âm thanh ngay trong lúc chạm (iPhone chỉ cho phát khi có thao tác của người dùng)
    try { this.switching = true; a.src = silentWav(); a.play().catch(() => {}); } catch { /* bỏ qua */ }
    this.setupMediaSession();
    this.emit();
    let first = null;
    try { first = await provider.next(); } catch (e) { console.warn(e); }
    if (gen !== this.gen) return;
    if (!first) { this.finish(); return; }
    const sec = first.contents?.sectionIndex ?? first.sectionIndex;
    const ch = chapterOf(this.getBookId(), sec);
    if (!ch) { this.giveUp(sec, first.text); return; }
    await this.playChapter(ch, { text: first.text }, gen);
  }

  async playChapter(ch, { text = null, at = null } = {}, gen = this.gen) {
    const bookId = this.getBookId();
    this.ch = ch;
    this.segs = null;
    this.idx = -1;
    const segsP = this.chapterSegs(ch.index).then((s) => { if (this.ch === ch) this.segs = this.alignSegs(ch, s); }).catch(() => {});
    let blob;
    try { blob = await chapterBlob(bookId, ch, this.getApiKey()); } catch (e) {
      if (gen !== this.gen) return;
      this.onError?.(e.message || String(e));
      this.giveUp(ch.index, text);
      return;
    }
    if (gen !== this.gen) return;
    const a = this.el();
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = URL.createObjectURL(blob);
    this.switching = true;
    a.src = this.url;
    a.playbackRate = this.getRate();
    a.defaultPlaybackRate = this.getRate();
    try { a.preservesPitch = true; } catch { /* bỏ qua */ }
    let t = at ?? 0;
    if (text != null && at == null) {
      const k = ch.sents.findIndex((s) => norm(s.text) === norm(text));
      if (k >= 0) t = ch.sents[k].t;
    }
    await new Promise((res) => {
      if (a.readyState >= 1) res();
      else { a.addEventListener('loadedmetadata', res, { once: true }); a.addEventListener('error', res, { once: true }); }
    });
    if (gen !== this.gen) return;
    try { a.currentTime = t; } catch { /* bỏ qua */ }
    this.setupMediaSession();
    if (this.state === 'playing') {
      try { await a.play(); } catch (e) {
        if (gen !== this.gen) return;
        console.warn('Sách nói: không phát được', e);
        this.switching = false;
        this.state = 'paused';
        this.emit();
        return;
      }
    }
    this.switching = false;
    await segsP;
    this.tick(true);
    prefetchAround(bookId, ch.index, this.getApiKey()).catch(() => {});
  }

  // Ghép câu trong manifest với câu trong sách (đúng thứ tự, khớp chữ) → dùng Range của sách để tô sáng
  alignSegs(ch, bookSegs) {
    let j = 0;
    return ch.sents.map((s) => {
      const want = norm(s.text);
      for (let k = j; k < Math.min(bookSegs.length, j + 8); k++) {
        if (norm(bookSegs[k].text) === want) { j = k + 1; return bookSegs[k]; }
      }
      return { text: s.text, offline: true, sectionIndex: ch.index, range: null };
    });
  }

  tick(force) {
    const a = this.audio;
    if (!a || !this.ch || this.state === 'idle') return;
    const t = a.currentTime;
    const S = this.ch.sents;
    let k = this.idx >= 0 && S[this.idx] && S[this.idx].t <= t ? this.idx : 0;
    while (k + 1 < S.length && S[k + 1].t <= t + 0.05) k++;
    if (k === this.idx && !force) return;
    this.idx = k;
    const seg = this.segs?.[k] || { text: S[k]?.text, offline: true, sectionIndex: this.ch.index, range: null };
    this.current = seg;
    this.onSegment?.(seg);
    this.updatePosition();
  }

  async chapterEnded() {
    if (this.state !== 'playing' || !this.ch) return;
    const bookId = this.getBookId();
    const next = nextChapter(bookId, this.ch.index);
    // Có chương trống (không có chữ) ở giữa thì bỏ qua; thiếu chương có chữ thì đọc tiếp bằng bộ đọc khác
    if (!next) { this.giveUp(this.ch.index + 1, null, true); return; }
    if (next.index !== this.ch.index + 1) {
      const gap = await this.chapterSegs(this.ch.index + 1).catch(() => []);
      if (gap.length) { this.giveUp(this.ch.index + 1, null, true); return; }
    }
    this.playChapter(next, { at: 0 });
  }

  // Không có âm thanh cho đoạn này → nhường cho bộ đọc khác, bắt đầu từ chương sectionIndex
  giveUp(sectionIndex, text, fromStart = false) {
    const prov = this.restProvider?.(sectionIndex, fromStart ? null : text);
    const was = this.state;
    this.stop(true);
    if (prov && was !== 'idle' && this.onMissing) this.onMissing(prov);
    else this.finish();
  }

  // Cho handoff(): câu đang đọc + bộ đọc tiếp từ câu sau
  nowSeg() { return this.current; }
  pendingSegs() { return []; }
  get provider() {
    if (!this.ch) return null;
    const after = this.ch.sents[this.idx + 1];
    return this.restProvider?.(after ? this.ch.index : this.ch.index + 1, after?.text ?? null) || null;
  }
  set provider(_) { /* bỏ qua */ }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.audio?.pause();
    this.emit();
  }
  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.audio?.play().catch(() => {});
    this.emit();
  }
  refresh() {
    if (this.audio) { this.audio.playbackRate = this.getRate(); this.audio.defaultPlaybackRate = this.getRate(); }
    this.updatePosition();
  }
  seekBy(sec) {
    const a = this.audio;
    if (!a || !this.ch) return;
    try { a.currentTime = Math.max(0, Math.min((a.duration || this.ch.dur) - 0.1, a.currentTime + sec)); } catch { /* bỏ qua */ }
  }
  // Nhảy câu trước / câu sau
  skipSentence(d) {
    const S = this.ch?.sents;
    if (!S || !this.audio) return;
    const k = Math.max(0, Math.min(S.length - 1, this.idx + d));
    try { this.audio.currentTime = S[k].t; } catch { /* bỏ qua */ }
    this.tick();
  }
  async skipChapter(d) {
    const bookId = this.getBookId();
    const list = books.get(bookId)?.manifest?.chapters || [];
    const i = list.indexOf(this.ch) + d;
    if (i < 0 || i >= list.length) return;
    this.playChapter(list[i], { at: 0 });
  }

  stop(silent) {
    this.gen++;
    const was = this.state;
    this.state = 'idle';
    this.current = null;
    this.ch = null;
    if (this.audio) { this.switching = true; this.audio.pause(); this.audio.removeAttribute('src'); try { this.audio.load(); } catch { /* bỏ qua */ } this.switching = false; }
    if (this.url) { URL.revokeObjectURL(this.url); this.url = null; }
    if (!silent && was !== 'idle') this.emit('stop');
    else this.updateMediaState();
  }
  finish() {
    this.state = 'idle';
    this.current = null;
    this.emit('end');
  }

  setupMediaSession() {
    const ms = navigator.mediaSession;
    if (!ms) return;
    try {
      const m = this.getMeta?.() || {};
      if (window.MediaMetadata) {
        ms.metadata = new MediaMetadata({
          title: m.album || m.title || 'Tree Ebook', artist: m.artist || '', album: m.title || '',
          artwork: m.artwork ? [{ src: m.artwork, sizes: '512x512' }] : [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
        });
      }
      const set = (a, fn) => { try { ms.setActionHandler(a, fn); } catch { /* không hỗ trợ */ } };
      set('play', () => this.resume());
      set('pause', () => this.pause());
      set('stop', () => this.stop());
      set('seekbackward', (d) => this.seekBy(-(d?.seekOffset || 10)));
      set('seekforward', (d) => this.seekBy(d?.seekOffset || 10));
      set('previoustrack', () => this.skipChapter(-1));
      set('nexttrack', () => this.skipChapter(1));
      set('seekto', (d) => { if (this.audio && d?.seekTime != null) this.audio.currentTime = d.seekTime; });
      this.updateMediaState();
    } catch { /* bỏ qua */ }
  }
  updatePosition() {
    const a = this.audio;
    try {
      if (a && navigator.mediaSession?.setPositionState && a.duration && Number.isFinite(a.duration)) {
        navigator.mediaSession.setPositionState({ duration: a.duration, playbackRate: a.playbackRate || 1, position: Math.min(a.currentTime, a.duration) });
      }
    } catch { /* bỏ qua */ }
  }
  updateMediaState() {
    try {
      if (navigator.mediaSession) navigator.mediaSession.playbackState = this.state === 'playing' ? 'playing' : this.state === 'paused' ? 'paused' : 'none';
    } catch { /* bỏ qua */ }
  }
  emit(ev) { this.updateMediaState(); this.onState?.(this.state, ev); }
}
