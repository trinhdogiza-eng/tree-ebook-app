// Giọng VieNeu (VieNeu-TTS v3 Turbo, mã nguồn mở) chạy ngay trong máy: model tải 1 lần (~230 MB) từ Hugging Face
// rồi lưu trong máy; việc tạo giọng chạy trong Web Worker (vieneu/worker.js) để không làm đơ trang sách.
import { CloudSpeaker, stream, timeStretch } from './read-aloud.js';

const WORKER_URL = new URL('../vieneu/worker.js', import.meta.url);
const VOICES_URL = new URL('../vieneu/voices.json', import.meta.url);
export const VIENEU_CACHE = 'vieneu-model-v1'; // trùng CACHE trong vieneu/worker.js
export const VIENEU_SIZE = '230 MB';
export const VIENEU_DEFAULT_VOICE = 'Hải Đăng';
export const VIENEU_SAMPLE = 'Xin chào, mình là giọng đọc VieNeu. Chúc bạn đọc sách vui vẻ!';
const HF = 'https://huggingface.co';
const MODEL_FILES = [
  `${HF}/pnnbao-ump/VieNeu-TTS-v3-Turbo/resolve/main/onnx_int8/vieneu_backbone_shared.data`,
  `${HF}/OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX/resolve/main/moss_audio_tokenizer_decode_shared.data`,
  `${HF}/pnnbao-ump/VieNeu-TTS-v3-Turbo/resolve/main/onnx_int8/vieneu_v3_heads.npz`,
];

// Danh sách giọng: [{ id, name, gender, region, style, description, featured }]
let voiceList = null;
export async function vieneuVoices() {
  if (!voiceList) {
    const j = await (await fetch(VOICES_URL)).json();
    voiceList = Object.entries(j.presets)
      .map(([id, v]) => ({ id, description: v.description, gender: v.gender, region: v.region, style: v.style, featured: v.featured || 0 }))
      .sort((a, b) => (a.featured || 99) - (b.featured || 99));
  }
  return voiceList;
}

// Đã tải model về máy chưa (kiểm tra các tệp lớn trong bộ nhớ đệm)
export async function vieneuStored() {
  try {
    const c = await caches.open(VIENEU_CACHE);
    for (const u of MODEL_FILES) if (!(await c.match(u))) return false;
    return true;
  } catch { return false; }
}

/* ----- Worker: chỉ tạo 1 lần, các câu xếp hàng lần lượt ----- */
let worker = null;
let ready = null;          // Promise khi model sẵn sàng
let progressCb = null;
const jobs = new Map();    // id → { resolve, reject }
let queue = [];            // câu chờ gửi sang worker
let busy = false;
let nextId = 1;
export const vieneuStats = { synthMs: 0, audioSec: 0, count: 0 };

function ensureWorker() {
  if (worker) return worker;
  worker = new Worker(WORKER_URL, { type: 'module' });
  worker.onmessage = ({ data: m }) => {
    if (m.type === 'progress') progressCb?.(m.loaded, m.total);
    else if (m.type === 'synth') {
      const j = jobs.get(m.id); jobs.delete(m.id); busy = false;
      vieneuStats.synthMs += m.ms; vieneuStats.audioSec += m.wav.length / m.sampleRate; vieneuStats.count++;
      j?.resolve(m);
      pumpQueue();
    } else if (m.type === 'error') {
      if (m.id && jobs.has(m.id)) { const j = jobs.get(m.id); jobs.delete(m.id); busy = false; j.reject(new Error(m.msg)); pumpQueue(); }
      else readyReject?.(new Error(m.msg));
    } else if (m.type === 'ready') { loaded = true; readyResolve?.(m); }
  };
  worker.onerror = (e) => { readyReject?.(new Error(e.message || 'Không chạy được giọng VieNeu')); };
  return worker;
}
let readyResolve = null;
let readyReject = null;

// Tải (lần đầu) và khởi động model. onProgress(loaded, total) theo byte.
// Bộ nhớ WebAssembly tối đa (MB) cho onnxruntime: model cần thực tế ~450 MB. Máy không cấp nổi mức đầu
// (iPhone: "RangeError: Out of memory") → bỏ worker, thử lại với mức nhỏ hơn.
const MEM_STEPS = [1024, 640];
export const isMemoryError = (msg) => /out of memory|no available backend|bad_alloc|RangeError|Aborted\(/i.test(String(msg || ''));
function loadOnce(maxMB) {
  ensureWorker();
  const p = new Promise((res, rej) => { readyResolve = res; readyReject = rej; });
  worker.postMessage({ type: 'load', maxMB });
  return p;
}
async function loadWithRetry() {
  for (let i = 0; ; i++) {
    try { return await loadOnce(MEM_STEPS[i]); } catch (e) {
      if (i + 1 >= MEM_STEPS.length || !isMemoryError(e?.message)) throw e;
      worker?.terminate(); worker = null; // bộ nhớ của lần thử trước được trả lại cùng worker
    }
  }
}
export function vieneuLoad(onProgress) {
  if (onProgress) progressCb = onProgress;
  if (!ready) {
    ready = loadWithRetry();
    ready.catch(() => { ready = null; worker?.terminate(); worker = null; }); // lỗi (mất mạng, thiếu bộ nhớ…) → lần sau thử lại từ đầu
  }
  return ready;
}
let loaded = false;
export const vieneuReady = () => loaded;

function pumpQueue() {
  if (busy || !queue.length) return;
  const job = queue.shift();
  busy = true;
  jobs.set(job.id, job);
  worker.postMessage({ type: 'synth', id: job.id, text: job.text, voice: job.voice });
}
// Tạo âm thanh cho 1 câu → { wav: Float32Array, sampleRate }
export function vieneuSynth(text, voice) {
  return vieneuLoad().then(() => new Promise((resolve, reject) => {
    queue.push({ id: nextId++, text, voice, resolve, reject });
    pumpQueue();
  }));
}
// Bỏ các câu đang chờ (chưa bắt đầu tạo) — khi dừng đọc / đổi giọng / đổi tốc độ
export function vieneuCancel() {
  const q = queue; queue = [];
  for (const j of q) j.reject(new Error('cancelled'));
}

function toBuffer({ wav, sampleRate }) {
  if (!stream.ctx) stream.ensure();
  const b = stream.ctx.createBuffer(1, wav.length, sampleRate);
  b.copyToChannel(wav, 0);
  return b;
}

// Nghe thử 1 giọng (phát thẳng, không qua bộ đọc sách)
let sampleSrc = null;
export async function vieneuPreview(voice, text = VIENEU_SAMPLE) {
  stream.ensure();
  const buf = toBuffer(await vieneuSynth(text, voice));
  try { sampleSrc?.stop(); } catch { /* đã dừng */ }
  const ctx = stream.ctx;
  sampleSrc = ctx.createBufferSource();
  sampleSrc.buffer = buf;
  sampleSrc.connect(ctx.destination);
  sampleSrc.start();
  return buf.duration;
}

// Bộ đọc sách bằng giọng VieNeu: phát qua luồng âm thanh liền mạch (đọc tiếp được khi khoá màn hình)
export class VieNeuSpeaker extends CloudSpeaker {
  // opts thêm: getVieNeuVoice()
  // Tạo trước nhiều câu hơn (các câu chờ lần lượt trong worker): máy tạo kịp thì có dự trữ cho lúc máy bận / tắt màn hình
  aheadMax = 12;
  synth(text) {
    const rate = this.getRate();
    return vieneuSynth(text, this.getVieNeuVoice()).then((r) => timeStretch(toBuffer(r), rate));
  }
  stop(silent) { vieneuCancel(); super.stop(silent); }
  refresh() { vieneuCancel(); super.refresh(); }
}
