// Web Worker: tải model, phát âm (sea-g2p WASM) và tạo giọng VieNeu — không làm đơ giao diện.
import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/ort.wasm.min.mjs';
import { Tokenizer } from 'https://cdn.jsdelivr.net/npm/@huggingface/tokenizers@0.2.0/dist/tokenizers.min.mjs';
import initG2p, { SeaG2p } from './g2p/sea_g2p_wasm.js';
import { VieNeuEngine, parseNpz, modelFiles, SAMPLE_RATE } from './vieneu-engine.js';

ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/';
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;

const CACHE = 'vieneu-v3-turbo';
const post = (type, data = {}) => self.postMessage({ type, ...data });
let engine = null, g2p = null, voices = null;

// Tải 1 file có báo tiến độ; lưu vào Cache Storage để lần sau không phải tải lại
async function fetchBytes(url, label, onBytes) {
  let cache = null;
  try { cache = await caches.open(CACHE); } catch { /* không có Cache API */ }
  let res = cache && await cache.match(url);
  const fromCache = !!res;
  if (!res) {
    res = await fetch(url);
    if (!res.ok) throw new Error(`Không tải được ${label} (HTTP ${res.status})`);
  }
  const total = +res.headers.get('content-length') || 0;
  const reader = res.clone().body.getReader();
  const parts = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); got += value.length; onBytes(got, total, fromCache);
  }
  const out = new Uint8Array(got); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  if (cache && !fromCache) {
    try { await cache.put(url, new Response(out, { headers: { 'content-type': 'application/octet-stream', 'content-length': String(got) } })); } catch (e) { post('log', { msg: 'Không lưu được vào bộ nhớ đệm: ' + e.message }); }
  }
  return out;
}

async function gunzip(bytes) {
  const ds = new DecompressionStream('gzip');
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer());
}

async function load(variant) {
  const t0 = performance.now();
  const F = modelFiles(variant);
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
    post('status', { msg: `Đang tải ${label}…` });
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
  engine = new VieNeuEngine({ ort, config, tokenizer, heads, sessions });
  voices = await (await fetch(new URL('./voices.json', import.meta.url))).json();
  post('ready', {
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
    if (data.type === 'load') await load(data.variant || 'onnx_int8');
    else if (data.type === 'speak') await speak(data.text, data.voice, data.opt || {});
    else if (data.type === 'stop') stopFlag = true;
    else if (data.type === 'phonemize') post('phonemes', { text: g2p.phonemize(data.text, true) });
  } catch (e) {
    post('error', { msg: e?.message || String(e) });
  }
};
