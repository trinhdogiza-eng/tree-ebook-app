// Chế độ "Tạo sách nói": app tự đọc trước các chương sắp tới bằng giọng VieNeu ngay trong máy (khi màn hình bật),
// mã hoá MP3 rồi lưu trong máy → phát bằng bộ phát sách nói (mượt, nghe được khi khoá máy).
// Cùng định dạng với công cụ máy tính tools/sach-noi (MP3 24 kHz, mốc từng câu).
const LAME = 'https://cdn.jsdelivr.net/npm/@breezystack/lamejs@1.2.7/dist/lamejs.js';
const SR = 24000;
const KBPS = 40;
const GAP_SENT = 0.30, GAP_PARA = 0.60;

let lame = null;
const loadLame = () => (lame ||= import(LAME));

// 48 kHz → 24 kHz (lọc thông thấp rồi lấy 1 mẫu mỗi 2 mẫu); tỉ lệ khác thì nội suy tuyến tính
const FIR = (() => {
  const n = 33, h = new Float32Array(n); let sum = 0;
  for (let i = 0; i < n; i++) {
    const x = i - (n - 1) / 2;
    const sinc = x === 0 ? 1 : Math.sin(Math.PI * x * 11000 / 24000) / (Math.PI * x * 11000 / 24000);
    h[i] = sinc * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
    sum += h[i];
  }
  for (let i = 0; i < n; i++) h[i] /= sum;
  return h;
})();
export function resample(x, from) {
  if (from === SR) return x;
  if (from === 2 * SR) {
    const out = new Float32Array(Math.floor(x.length / 2)), half = (FIR.length - 1) / 2;
    for (let o = 0; o < out.length; o++) {
      const c = o * 2; let acc = 0;
      for (let k = 0; k < FIR.length; k++) { const j = c + k - half; if (j >= 0 && j < x.length) acc += x[j] * FIR[k]; }
      out[o] = acc;
    }
    return out;
  }
  const ratio = from / SR, out = new Float32Array(Math.floor(x.length / ratio));
  for (let o = 0; o < out.length; o++) {
    const p = o * ratio, i = Math.floor(p), f = p - i;
    out[o] = (x[i] || 0) * (1 - f) + (x[i + 1] || 0) * f;
  }
  return out;
}
// Cắt im lặng ở 2 đầu câu (giữ 40 ms) — giống công cụ máy tính
export function trimEdges(x, sr) {
  const win = Math.max(1, Math.round(sr * 0.01)), thr = 10 ** (-45 / 20), keep = Math.round(sr * 0.04);
  const n = Math.floor(x.length / win);
  let a = -1, b = -1;
  for (let w = 0; w < n; w++) {
    let s = 0; for (let i = w * win; i < (w + 1) * win; i++) s += Math.abs(x[i]);
    if (s / win > thr) { if (a < 0) a = w; b = w; }
  }
  if (a < 0) return x.subarray(0, 0);
  return x.subarray(Math.max(0, a * win - keep), Math.min(x.length, (b + 1) * win + keep));
}
function toI16(x) {
  const out = new Int16Array(x.length);
  for (let i = 0; i < x.length; i++) { const v = Math.max(-1, Math.min(1, x[i])); out[i] = v < 0 ? v * 0x8000 : v * 0x7fff; }
  return out;
}

// opts: synth(text) → { wav, sampleRate }, chapterSegs(idx) → [{ text, paraEnd }], hasChapter(idx), sectionCount(),
//       save(ch, blob), onProgress({ idx, k, n, speed, done, total }), onDone(reason)
export class AudiobookMaker {
  constructor(opts) { Object.assign(this, opts); this.running = false; this.gen = 0; this.speed = null; }

  // Tạo lần lượt tối đa `max` chương còn thiếu, bắt đầu từ chương `from`
  async start(from, max = Infinity) {
    this.stop();
    const gen = ++this.gen;
    this.running = true;
    this.made = 0;
    let synthSec = 0, audioSec = 0;
    try {
      const { Mp3Encoder } = await loadLame();
      // max = số chương có chữ cần có sẵn tính từ `from` (chương đã có cũng tính) → chỉ tạo phần còn thiếu trong khoảng đó
      let seen = 0;
      for (let idx = from; idx < this.sectionCount() && seen < max; idx++) {
        if (gen !== this.gen) return;
        if (this.hasChapter(idx)) { seen++; continue; }
        const segs = (await this.chapterSegs(idx)).filter((s) => s.text);
        if (gen !== this.gen) return;
        if (!segs.length) continue;
        seen++;
        const enc = new Mp3Encoder(1, SR, KBPS);
        const parts = [];
        const sents = [];
        let pos = 0;
        for (let k = 0; k < segs.length; k++) {
          await this.waitVisible(gen);
          if (gen !== this.gen) return;
          const t0 = performance.now();
          let r;
          for (let tries = 0; ; tries++) {
            try { r = await this.synth(segs[k].text); break; } catch (e) {
              if (gen !== this.gen) return;
              // Bị huỷ vì bộ đọc VieNeu dừng/đổi giọng (dùng chung hàng đợi) → thử lại; lỗi khác thì dừng hẳn
              if (!/cancel/i.test(String(e?.message || e)) || tries > 5) throw e;
              await new Promise((res) => setTimeout(res, 500));
            }
          }
          if (gen !== this.gen) return;
          synthSec += (performance.now() - t0) / 1000;
          const pcm = resample(trimEdges(r.wav, r.sampleRate), r.sampleRate);
          audioSec += pcm.length / SR;
          this.speed = audioSec / Math.max(synthSec, 0.01);
          const gap = new Float32Array(Math.round((segs[k].paraEnd ? GAP_PARA : GAP_SENT) * SR));
          sents.push({ text: segs[k].text, t: +(pos / SR).toFixed(3), e: +((pos + pcm.length) / SR).toFixed(3), ...(segs[k].paraEnd ? { para: true } : {}) });
          for (const chunk of [pcm, gap]) {
            const out = enc.encodeBuffer(toI16(chunk));
            if (out.length) parts.push(new Uint8Array(out));
            pos += chunk.length;
          }
          this.onProgress?.({ idx, k: k + 1, n: segs.length, speed: this.speed, made: this.made });
        }
        const tail = enc.flush();
        if (tail.length) parts.push(new Uint8Array(tail));
        const ch = { index: idx, href: this.hrefOf?.(idx) || '', file: `c${String(idx).padStart(4, '0')}.mp3`, dur: +(pos / SR).toFixed(2), sents };
        await this.save(ch, new Blob(parts, { type: 'audio/mpeg' }));
        this.made++;
        this.onProgress?.({ idx, k: segs.length, n: segs.length, speed: this.speed, made: this.made, saved: true });
      }
      if (gen === this.gen) { this.running = false; this.onDone?.('done'); }
    } catch (e) {
      if (gen !== this.gen) return;
      this.running = false;
      this.onDone?.('error', e);
    }
  }

  // Trình duyệt dừng chạy khi tắt màn hình → chờ mở lại (không tính vào tốc độ)
  async waitVisible(gen) {
    while (typeof document !== 'undefined' && document.hidden && gen === this.gen) await new Promise((r) => setTimeout(r, 1000));
  }

  stop() {
    if (!this.running) { this.gen++; return; }
    this.gen++;
    this.running = false;
    this.onDone?.('stopped');
  }
}
