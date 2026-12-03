// Web Worker: tải model, phát âm (sea-g2p WASM) và tạo giọng VieNeu — không làm đơ giao diện.
import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/ort.wasm.min.mjs';
import { Tokenizer } from 'https://cdn.jsdelivr.net/npm/@huggingface/tokenizers@0.2.0/dist/tokenizers.min.mjs';
import initG2p, { SeaG2p, Mat } from './g2p/sea_g2p_wasm.js';
import { VieNeuEngine, parseNpz, modelFiles, SAMPLE_RATE } from './engine.js';

ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/';
// Nhiều luồng khi trang được "cô lập" (sw.js thêm COOP/COEP) — tạo giọng nhanh gấp ~1.5–2 lần
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) : 1;

export const CACHE = 'vieneu-model-v1'; // sw.js giữ lại mọi bộ nhớ đệm tên 'vieneu-…' khi cập nhật app
const post = (type, data = {}) => self.postMessage({ type, ...data });
let engine = null, g2p = null, voices = null;

// Tải 1 file có báo tiến độ; lưu vào Cache Storage để lần sau không phải tải lại.
// Tiết kiệm bộ nhớ (iPhone giới hạn bộ nhớ cho trang/worker, model ~230 MB): tải thẳng vào bộ nhớ đệm trên đĩa
// rồi đọc lại 1 lần vào đúng 1 mảng cấp sẵn — không còn giữ 2–3 bản sao cùng lúc (clone + từng mẩu + mảng ghép).
async function fetchBytes(url, label, onBytes) {
  let cache = null;
  try { cache = await caches.open(CACHE); } catch { /* không có Cache API */ }
  let res = cache && await cache.match(url);
  const fromCache = !!res;
  if (!res) {
    try { res = await fetch(url); } catch (e) { throw new Error(`Không tải được ${label} (${e.message || 'mất mạng'})`); }
    if (!res.ok) throw new Error(`Không tải được ${label} (HTTP ${res.status})`);
  }
  const total = +res.headers.get('content-length') || 0;
  let out = new Uint8Array(total || 1 << 20), got = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (got + value.length > out.length) { const bigger = new Uint8Array(Math.max(out.length * 2, got + value.length)); bigger.set(out.subarray(0, got)); out = bigger; }
    out.set(value, got); got += value.length; onBytes(got, total, fromCache);
  }
  if (got !== out.length) out = out.slice(0, got);
  if (cache && !fromCache) {
    try { await cache.put(url, new Response(out, { headers: { 'content-type': 'application/octet-stream', 'content-length': String(got) } })); } catch (e) { post('log', { msg: 'Không lưu được vào bộ nhớ đệm: ' + e.message }); }
  }
  return out;
}

async function gunzip(bytes) {
  const ds = new DecompressionStream('gzip');
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer());
}

let loading = null;
const load = (variant = 'onnx_int8', hf) => (loading ||= doLoad(variant, hf).catch((e) => { loading = null; throw e; }));
async function doLoad(variant, hf) {
  const t0 = performance.now();
  const F = modelFiles(variant, hf || undefined);
  const list = [
    ['dict', new URL('./sea_g2p.bin.gz', import.meta.url).href, 'từ điển phát âm'],
    ['config', F.config, 'config'], ['tokenizer', F.tokenizer, 'tokenizer'],
    ['heads', F.heads, 'bảng nhúng (heads)'],
    ['prefill', F.prefill, 'prefill'], ['decode', F.decode, 'decode'], ['acoustic', F.acoustic, 'acoustic'],
    ['backboneData', F.backboneData, 'backbone'],
    ['codec', F.codec, 'codec'], ['codecData', F.codecData, 'codec data'],
  ];
  const got = {}, totals = {};
  const report = () => {
    let a = 0, b = 0;
    for (const k in totals) { a += got[k] || 0; b += totals[k] || 0; }
    post('progress', { loaded: a, total: b });
  };
  const files = {};
  // tải tuần tự từng file lớn để không vượt bộ nhớ khi mạng chậm
  for (const [k, url, label] of list) {
    post('status', { msg: `Đang tải ${label}…`, key: k });
    files[k] = await fetchBytes(url, label, (g, t) => { got[k] = g; totals[k] = Math.max(t, g); report(); });
  }
  const tDl = performance.now();

  post('status', { msg: 'Khởi động bộ phát âm…' });
  await initG2p({ module_or_path: new URL('./g2p/sea_g2p_wasm_bg.wasm', import.meta.url) });
  g2p = new SeaG2p(await gunzip(files.dict));
  files.dict = null;

  post('status', { msg: 'Khởi động model…' });
  const dec = new TextDecoder();
  const config = JSON.parse(dec.decode(files.config));
  const tokenizer = new Tokenizer(JSON.parse(dec.decode(files.tokenizer)), {});
  const heads = await parseNpz(files.heads); files.heads = null;
  const opts = (dataName, data) => ({
    executionProviders: ['wasm'], graphOptimizationLevel: 'all',
    ...(data ? { externalData: [{ path: dataName, data }] } : {}),
  });
  const sessions = {
    prefill: await ort.InferenceSession.create(files.prefill, opts('vieneu_backbone_shared.data', files.backboneData)),
    decode: await ort.InferenceSession.create(files.decode, opts('vieneu_backbone_shared.data', files.backboneData)),
    acoustic: await ort.InferenceSession.create(files.acoustic, opts()),
    codec: await ort.InferenceSession.create(files.codec, opts('moss_audio_tokenizer_decode_shared.data', files.codecData)),
  };
  for (const k in files) files[k] = null;
  engine = new VieNeuEngine({ ort, config, tokenizer, heads, sessions, Mat });
  voices = await (await fetch(new URL('./voices.json', import.meta.url))).json();
  return ({
    downloadSec: (tDl - t0) / 1000, initSec: (performance.now() - tDl) / 1000,
    threads: ort.env.wasm.numThreads, isolated: self.crossOriginIsolated,
  });
}

// Tách câu: ngắt ở . ! ? … và xuống dòng; câu dài cắt ở dấu phẩy
function sentences(text, max = 200) {
  const out = [];
  for (const para of text.split(/\n+/)) {
    const parts = para.match(/[^.!?…]+[.!?…]*["”’)]*\s*/g) || [];
    for (let s of parts) {
      s = s.trim();
      while (s.length > max) {
        let cut = s.lastIndexOf(', ', max);
        if (cut < max * 0.4) cut = s.lastIndexOf(' ', max);
        if (cut < max * 0.4) cut = max;
        out.push(s.slice(0, cut + 1).trim()); s = s.slice(cut + 1).trim();
      }
      if (/[\p{L}\p{N}]/u.test(s)) out.push(s);
    }
  }
  return out;
}

// Câu dài → cắt thành đoạn ≤ 160 ký tự (giới hạn ngữ cảnh của model), tạo từng đoạn rồi nối lại
function pieces(text, max = 160) {
  const out = [];
  let s = text.trim();
  while (s.length > max) {
    let cut = Math.max(s.lastIndexOf(', ', max), s.lastIndexOf('; ', max), s.lastIndexOf(': ', max));
    if (cut < max * 0.4) cut = s.lastIndexOf(' ', max);
    if (cut < max * 0.4) cut = max - 1;
    out.push(s.slice(0, cut + 1).trim()); s = s.slice(cut + 1).trim();
  }
  if (s) out.push(s);
  return out.filter((x) => /[\p{L}\p{N}]/u.test(x));
}
async function synth(text, voiceName) {
  const voice = voices.presets[voiceName] || voices.presets[voices.default_voice];
  const parts = [];
  for (const t of pieces(text)) {
    const frames = await engine.generate(g2p.phonemize(t, true), voice);
    parts.push(await engine.decode(frames));
  }
  const gap = Math.round(SAMPLE_RATE * 0.12);
  const n = parts.reduce((a, w) => a + w.length, 0) + gap * Math.max(0, parts.length - 1);
  const wav = new Float32Array(n); let o = 0;
  parts.forEach((w, i) => { wav.set(w, o); o += w.length + (i < parts.length - 1 ? gap : 0); });
  return wav;
}

let stopFlag = false;
async function speak(text, voiceName, opt) {
  stopFlag = false;
  const voice = voices.presets[voiceName];
  const list = sentences(text);
  post('plan', { count: list.length });
  for (let i = 0; i < list.length && !stopFlag; i++) {
    const t0 = performance.now();
    const ph = g2p.phonemize(list[i], true);
    const t1 = performance.now();
    const frames = await engine.generate(ph, voice, opt);
    const t2 = performance.now();
    const wav = await engine.decode(frames);
    const t3 = performance.now();
    post('audio', {
      index: i, text: list[i], phonemes: ph, wav, sampleRate: SAMPLE_RATE,
      g2pMs: t1 - t0, genMs: t2 - t1, codecMs: t3 - t2, frames: frames.length,
    }, );
  }
  post('done', { stopped: stopFlag });
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') post('ready', await load(data.variant || 'onnx_int8', data.hf));
    else if (data.type === 'synth') {
      await load();
      const t0 = performance.now();
      const wav = await synth(data.text, data.voice);
      self.postMessage({ type: 'synth', id: data.id, wav, sampleRate: SAMPLE_RATE, ms: performance.now() - t0 }, [wav.buffer]);
    }
    else if (data.type === 'speak') await speak(data.text, data.voice, data.opt || {});
    else if (data.type === 'stop') stopFlag = true;
    else if (data.type === 'phonemize') post('phonemes', { text: g2p.phonemize(data.text, true) });
  } catch (e) {
    post('error', { id: data.id, msg: e?.message || String(e) });
  }
};
