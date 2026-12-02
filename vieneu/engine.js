// VieNeu-TTS v3 Turbo chạy hoàn toàn trên máy (trình duyệt / Node) bằng onnxruntime.
// Chuyển từ bản Python không cần PyTorch của dự án gốc:
//   https://github.com/pnnbao97/VieNeu-TTS  (src/vieneu/_v3_turbo_engine/onnx_runtime_lite.py, Apache-2.0)
// Model: pnnbao-ump/VieNeu-TTS-v3-Turbo (Apache-2.0); codec: OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX.
// Mã nguồn này không phụ thuộc trình duyệt: mọi việc tải file / tạo phiên ONNX do nơi gọi truyền vào.

export const SAMPLE_RATE = 48000;
const FRAMES_PER_SEC = 12.5;
const REP_WINDOW = 64;

// ---------- Đọc file .npz (zip chứa các mảng .npy) ----------
async function inflateRaw(bytes) {
  const ds = new DecompressionStream('deflate-raw');
  const buf = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
  return new Uint8Array(buf);
}

function f16ToF32(u16) {
  const out = new Float32Array(u16.length);
  for (let i = 0; i < u16.length; i++) {
    const h = u16[i];
    const s = (h & 0x8000) ? -1 : 1;
    const e = (h >> 10) & 0x1f;
    const f = h & 0x3ff;
    out[i] = e === 0 ? s * 2 ** -14 * (f / 1024)
      : e === 31 ? (f ? NaN : s * Infinity)
        : s * 2 ** (e - 15) * (1 + f / 1024);
  }
  return out;
}

function parseNpy(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const major = bytes[6];
  const hlen = major === 1 ? dv.getUint16(8, true) : dv.getUint32(8, true);
  const hstart = major === 1 ? 10 : 12;
  const header = new TextDecoder().decode(bytes.subarray(hstart, hstart + hlen));
  const descr = /'descr':\s*'([^']+)'/.exec(header)[1];
  const fortran = /'fortran_order':\s*True/.test(header);
  if (fortran) throw new Error('npy fortran_order không hỗ trợ');
  const shapeStr = /'shape':\s*\(([^)]*)\)/.exec(header)[1];
  const shape = shapeStr.split(',').map((s) => s.trim()).filter(Boolean).map(Number);
  const off = hstart + hlen;
  const raw = bytes.slice(off); // copy → căn lề đúng
  let data;
  if (descr === '<f4') data = new Float32Array(raw.buffer, 0, raw.byteLength / 4);
  else if (descr === '<f2') data = f16ToF32(new Uint16Array(raw.buffer, 0, raw.byteLength / 2));
  else if (descr === '<f8') data = Float32Array.from(new Float64Array(raw.buffer, 0, raw.byteLength / 8));
  else throw new Error('npy dtype chưa hỗ trợ: ' + descr);
  return { data, shape };
}

export async function parseNpz(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // tìm End Of Central Directory
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 70000); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('npz hỏng');
  let n = dv.getUint16(eocd + 10, true);
  let cd = dv.getUint32(eocd + 16, true);
  let cdSize = dv.getUint32(eocd + 12, true);
  // zip64 (file lớn) → đọc locator
  if (cd === 0xffffffff || n === 0xffff) {
    const loc = eocd - 20;
    const z64 = Number(dv.getBigUint64(loc + 8, true));
    n = Number(dv.getBigUint64(z64 + 32, true));
    cdSize = Number(dv.getBigUint64(z64 + 40, true));
    cd = Number(dv.getBigUint64(z64 + 48, true));
  }
  const out = {};
  let p = cd;
  for (let k = 0; k < n; k++) {
    const method = dv.getUint16(p + 10, true);
    let csize = dv.getUint32(p + 20, true);
    let usize = dv.getUint32(p + 24, true);
    const fnLen = dv.getUint16(p + 28, true);
    const exLen = dv.getUint16(p + 30, true);
    const cmLen = dv.getUint16(p + 32, true);
    let lho = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + fnLen));
    // extra zip64
    let e = p + 46 + fnLen;
    const eEnd = e + exLen;
    while (e < eEnd) {
      const id = dv.getUint16(e, true); const sz = dv.getUint16(e + 2, true);
      if (id === 1) {
        let q = e + 4;
        if (usize === 0xffffffff) { usize = Number(dv.getBigUint64(q, true)); q += 8; }
        if (csize === 0xffffffff) { csize = Number(dv.getBigUint64(q, true)); q += 8; }
        if (lho === 0xffffffff) { lho = Number(dv.getBigUint64(q, true)); q += 8; }
      }
      e += 4 + sz;
    }
    const lfnLen = dv.getUint16(lho + 26, true);
    const lexLen = dv.getUint16(lho + 28, true);
    const ds = lho + 30 + lfnLen + lexLen;
    let body = bytes.subarray(ds, ds + csize);
    if (method === 8) body = await inflateRaw(body);
    else if (method !== 0) throw new Error('npz nén kiểu lạ: ' + method);
    out[name.replace(/\.npy$/, '')] = parseNpy(body);
    p += 46 + fnLen + exLen + cmLen;
  }
  return out;
}

// ---------- Trần số frame (giống core_utils.max_expected_frames) ----------
const MARKUP_RE = /<\|emotion_\d+\|>|<\/?en>/g;
const IPA_VOWELS = new Set('aeiouyæɐɑɒɔəɘɛɜɤɯɵøœʉʊʌɪɨɚɝᵻᵿ');
const isAlpha = (ch) => /\p{L}/u.test(ch);
export function syllableCount(ph) {
  const s = (ph || '').replace(MARKUP_RE, '');
  let total = 0;
  for (const tok of s.split(/\s+/)) {
    if (!tok) continue;
    let groups = 0, inV = false, cons = true;
    for (const ch of tok) {
      if (IPA_VOWELS.has(ch)) {
        if (!inV && cons) groups++;
        inV = true; cons = false;
      } else if ('ːˈˌ'.includes(ch) || /\d/.test(ch)) {
        if ('ˈˌ'.includes(ch) && groups > 0) { inV = false; cons = true; } else inV = false;
      } else { inV = false; cons = true; }
    }
    if ([...tok].some(isAlpha)) total += Math.max(1, groups);
  }
  return total;
}
export function maxExpectedFrames(ph) {
  const stripped = (ph || '').replace(MARKUP_RE, '');
  const effLen = [...stripped].length;
  let cap = 24 + Math.ceil(2.0 * effLen);
  const cueOnly = (ph || '').includes('<|emotion_') && ![...stripped].some(isAlpha);
  if (cueOnly) return Math.min(cap, 13);
  if (!(ph || '').includes('<|emotion_')) {
    const syl = Math.max(1, syllableCount(ph));
    if (syl <= 4 && effLen <= 24 * syl) cap = Math.min(cap, 13 + 5 * (syl - 1));
  }
  return cap;
}

// ---------- Lịch sử phạt lặp theo cửa sổ trượt ----------
class ChannelWindow {
  constructor(w) { this.seen = new Map(); this.order = []; this.w = w; }
  add(c) {
    this.seen.set(c, (this.seen.get(c) || 0) + 1);
    this.order.push(c);
    if (this.order.length > this.w) {
      const old = this.order.shift();
      const n = this.seen.get(old);
      if (n <= 1) this.seen.delete(old); else this.seen.set(old, n - 1);
    }
  }
}

// ---------- Engine ----------
export class VieNeuEngine {
  /**
   * @param {object} o
   *  ort: module onnxruntime (web hoặc node)
   *  config, tokenizer (có .encode(text,{add_special_tokens:false}).ids), heads (kết quả parseNpz)
   *  sessions: { prefill, decode, acoustic, codec } (InferenceSession đã tạo)
   */
  constructor({ ort, config, tokenizer, heads, sessions, Mat }) {
    this.ort = ort;
    const c = config;
    this.cfg = c;
    this.nvq = +c.n_vq; this.H = +c.hidden_size; this.L = +c.num_hidden_layers;
    this.Lloc = +(c.local_num_hidden_layers ?? 1);
    this.nHloc = +(c.local_num_attention_heads ?? 8);
    this.hdloc = this.H / this.nHloc;
    this.pad = +c.audio_pad_token_id; this.tps = +c.text_prompt_start_token_id;
    this.tpe = +c.text_prompt_end_token_id; this.sgs = +c.speech_generation_start_token_id;
    this.eos = +c.speech_generation_end_token_id; this.refSlot = +c.audio_ref_slot_token_id;
    this.style = +(c.default_style_token_id ?? 16);
    this.useSpk = !!c.use_speaker_embedding;
    this.tok = tokenizer;
    this.textEmb = heads.text_emb.data; this.Vt = heads.text_emb.shape[0];
    this.audioEmb = heads.audio_emb.data; this.Va = heads.audio_emb.shape[1];
    if (this.useSpk) {
      this.xw = heads.xvec_w.data; this.spkDim = heads.xvec_w.shape[1];
      this.xb = heads.xvec_b.data; this.lnw = heads.xvec_ln_w.data; this.lnb = heads.xvec_ln_b.data;
      this.lneps = heads.xvec_ln_eps.data[0];
    }
    this.s = sessions;
    // Mat (WASM SIMD, từ g2p/sea_g2p_wasm.js): tính logits nhanh hơn JS thuần ~4–8 lần
    if (Mat) { this.audioMat = new Mat(this.audioEmb, this.H); this.textMat = new Mat(this.textEmb, this.H); }
  }

  T(type, data, dims) { return new this.ort.Tensor(type, data, dims); }
  i64(arr, dims) { return this.T('int64', BigInt64Array.from(arr.map((x) => BigInt(x))), dims); }

  anchor(spk) {
    if (!this.useSpk) return null;
    const H = this.H, D = this.spkDim, v = new Float32Array(H);
    for (let h = 0; h < H; h++) {
      let s = this.xb[h]; const o = h * D;
      for (let d = 0; d < D; d++) s += spk[d] * this.xw[o + d];
      v[h] = s;
    }
    let mean = 0; for (let h = 0; h < H; h++) mean += v[h]; mean /= H;
    let vr = 0; for (let h = 0; h < H; h++) vr += (v[h] - mean) ** 2; vr /= H;
    const sd = Math.sqrt(vr + this.lneps);
    for (let h = 0; h < H; h++) v[h] = ((v[h] - mean) / sd) * this.lnw[h] + this.lnb[h];
    return v;
  }

  // rows: mảng các hàng [text_id, code_0..code_{nvq-1}] → Float32Array (T*H)
  embedRows(rows, anchor) {
    const H = this.H, out = new Float32Array(rows.length * H);
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r], o = r * H, t = row[0] * H;
      for (let h = 0; h < H; h++) out[o + h] = this.textEmb[t + h];
      for (let ch = 0; ch < this.nvq; ch++) {
        const id = row[ch + 1];
        if (id === this.pad) continue;
        const b = (ch * this.Va + id) * H;
        for (let h = 0; h < H; h++) out[o + h] += this.audioEmb[b + h];
      }
      if (anchor) for (let h = 0; h < H; h++) out[o + h] += anchor[h];
    }
    return out;
  }

  buildRows(phonemes, refCodes) {
    const ids = this.tok.encode(phonemes, { add_special_tokens: false }).ids;
    const text = [this.style, this.tps, ...ids, this.tpe];
    const rows = text.map((t) => [t, ...new Array(this.nvq).fill(this.pad)]);
    if (refCodes) for (const fr of refCodes) rows.push([this.refSlot, ...fr]);
    return rows;
  }

  sample(logits, temperature, topK, topP, repPen, prev) {
    if (repPen !== 1 && prev && prev.seen.size) {
      for (const i of prev.seen.keys()) { const v = logits[i]; logits[i] = v < 0 ? v * repPen : v / repPen; }
    }
    const V = logits.length;
    if (!(temperature > 0)) { let b = 0; for (let i = 1; i < V; i++) if (logits[i] > logits[b]) b = i; return b; }
    const k = topK > 0 && topK < V ? topK : V;
    // giữ k ứng viên lớn nhất (mảng đã sắp giảm dần) — không cần sắp xếp cả 1024 giá trị
    const ci = new Int32Array(k), cv = new Float32Array(k).fill(-Infinity);
    for (let i = 0; i < V; i++) {
      const v = logits[i];
      if (v <= cv[k - 1]) continue;
      let j = k - 1;
      while (j > 0 && cv[j - 1] < v) { cv[j] = cv[j - 1]; ci[j] = ci[j - 1]; j--; }
      cv[j] = v; ci[j] = i;
    }
    const p = new Float64Array(k); let sum = 0;
    for (let j = 0; j < k; j++) { p[j] = Math.exp((cv[j] - cv[0]) / temperature); sum += p[j]; }
    for (let j = 0; j < k; j++) p[j] /= sum;
    if (topP < 1) {
      let cum = 0; sum = 0;
      for (let j = 0; j < k; j++) { const keep = cum < topP; cum += p[j]; if (!keep) p[j] = 0; sum += p[j]; }
      for (let j = 0; j < k; j++) p[j] /= sum;
    }
    const r = Math.random(); let acc = 0;
    for (let j = 0; j < k; j++) { acc += p[j]; if (r < acc) return ci[j]; }
    return ci[0];
  }

  // vec (H) · audio_emb[ch]ᵀ → logits (Va)
  audioLogits(vec, ch) {
    if (this.audioMat) return this.audioMat.matvec(vec, ch * this.Va, this.Va);
    const H = this.H, Va = this.Va, out = new Float32Array(Va), base = ch * Va * H, E = this.audioEmb;
    for (let v = 0; v < Va; v++) {
      let s = 0; const o = base + v * H;
      for (let h = 0; h < H; h++) s += vec[h] * E[o + h];
      out[v] = s;
    }
    return out;
  }

  emptyPast() {
    const feed = {};
    for (let i = 0; i < this.Lloc; i++) {
      feed[`past_k_${i}`] = this.T('float32', new Float32Array(0), [1, this.nHloc, 0, this.hdloc]);
      feed[`past_v_${i}`] = this.T('float32', new Float32Array(0), [1, this.nHloc, 0, this.hdloc]);
    }
    return feed;
  }

  async run(sess, feed) {
    const r = await sess.run(feed);
    return sess.outputNames.map((n) => r[n]);
  }

  async acousticFrame(h, opt, hist) {
    const H = this.H, s = this.s.acoustic;
    const tok = new Float32Array(2 * H);
    tok.set(h, 0); tok.set(this.textEmb.subarray(this.sgs * H, this.sgs * H + H), H);
    let out = await this.run(s, { token_emb: this.T('float32', tok, [1, 2, H]), position_ids: this.i64([0, 1], [1, 2]), ...this.emptyPast() });
    let hid = out[0].data;
    let pk = out.slice(1, 1 + this.Lloc), pv = out.slice(1 + this.Lloc, 1 + 2 * this.Lloc);
    const slot0 = hid.slice(0, H);
    const samp = (ch, vec) => {
      const code = this.sample(this.audioLogits(vec, ch), opt.temperature, opt.topK, opt.topP, opt.repPen, hist?.[ch]);
      hist?.[ch].add(code);
      return code;
    };
    const codes = [samp(0, hid.subarray(H, 2 * H))];
    for (let ch = 1; ch < this.nvq; ch++) {
      const b = ((ch - 1) * this.Va + codes[ch - 1]) * H;
      const feed = { token_emb: this.T('float32', this.audioEmb.slice(b, b + H), [1, 1, H]), position_ids: this.i64([ch + 1], [1, 1]) };
      for (let i = 0; i < this.Lloc; i++) { feed[`past_k_${i}`] = pk[i]; feed[`past_v_${i}`] = pv[i]; }
      out = await this.run(s, feed);
      hid = out[0].data;
      pk = out.slice(1, 1 + this.Lloc); pv = out.slice(1 + this.Lloc, 1 + 2 * this.Lloc);
      codes.push(samp(ch, hid.subarray(0, H)));
    }
    // text head: argmax(slot0 · text_embᵀ) == EOS ?
    let best = 0, bv = -Infinity;
    if (this.textMat) best = this.textMat.argmax(slot0, 0, this.Vt);
    else for (let v = 0; v < this.Vt; v++) {
      let sum = 0; const o = v * H;
      for (let k = 0; k < H; k++) sum += slot0[k] * this.textEmb[o + k];
      if (sum > bv) { bv = sum; best = v; }
    }
    return { codes, eos: best === this.eos };
  }

  /** Sinh mã âm thanh cho 1 chuỗi phoneme. Trả về mảng frame (mỗi frame nvq mã). */
  async generate(phonemes, voice, opt = {}) {
    opt = { temperature: 0.8, topK: 25, topP: 0.95, repPen: 1.2, maxFrames: 300, ...opt };
    const maxFrames = Math.min(opt.maxFrames, maxExpectedFrames(phonemes));
    const anchor = this.anchor(voice.speaker_emb);
    const rows = this.buildRows(phonemes, voice.codes);
    const H = this.H, Tp = rows.length;
    const pe = this.embedRows(rows, anchor);
    let out = await this.run(this.s.prefill, { inputs_embeds: this.T('float32', pe, [1, Tp, H]) });
    let pastK = out.slice(1, 1 + this.L), pastV = out.slice(1 + this.L, 1 + 2 * this.L);
    let h = out[0].data.slice((Tp - 1) * H, Tp * H);
    const hist = opt.repPen !== 1 ? Array.from({ length: this.nvq }, () => new ChannelWindow(REP_WINDOW)) : null;
    const frames = [];
    for (let t = 0; t < maxFrames; t++) {
      const { codes, eos } = await this.acousticFrame(h, opt, hist);
      frames.push(codes);
      opt.onFrame?.(t);
      if (eos) break;
      const se = this.embedRows([[this.sgs, ...codes]], anchor);
      const feed = { inputs_embeds: this.T('float32', se, [1, 1, H]), position_ids: this.i64([Tp + t], [1, 1]) };
      for (let i = 0; i < this.L; i++) { feed[`past_k_${i}`] = pastK[i]; feed[`past_v_${i}`] = pastV[i]; }
      out = await this.run(this.s.decode, feed);
      h = out[0].data.slice(0, H);
      pastK = out.slice(1, 1 + this.L); pastV = out.slice(1 + this.L, 1 + 2 * this.L);
    }
    return frames;
  }

  /** frames → Float32Array âm thanh 48 kHz mono */
  async decode(frames) {
    if (!frames.length) return new Float32Array(0);
    const T = frames.length, n = this.nvq, codes = new Int32Array(T * n);
    frames.forEach((f, i) => codes.set(f, i * n));
    const out = await this.run(this.s.codec, {
      audio_codes: this.T('int32', codes, [1, T, n]),
      audio_code_lengths: this.T('int32', Int32Array.of(T), [1]),
    });
    const a = out[0], [, C, N] = a.dims, d = a.data, wav = new Float32Array(N);
    for (let c = 0; c < C; c++) for (let i = 0; i < N; i++) wav[i] += d[c * N + i] / C;
    return wav;
  }

  async synthPhonemes(phonemes, voice, opt) {
    const frames = await this.generate(phonemes, voice, opt);
    return { wav: await this.decode(frames), frames: frames.length };
  }
}

// Danh sách file cần tải (bản int8 ~ 170 MB + codec ~ 45 MB)
export const HF = 'https://huggingface.co';
export const MODEL_REPO = 'pnnbao-ump/VieNeu-TTS-v3-Turbo';
export const CODEC_REPO = 'OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX';
export function modelFiles(variant = 'onnx_int8', hf = HF) {
  const m = (f) => `${hf}/${MODEL_REPO}/resolve/main/${variant}/${f}`;
  const c = (f) => `${hf}/${CODEC_REPO}/resolve/main/${f}`;
  return {
    config: m('config.json'), tokenizer: m('tokenizer.json'), heads: m('vieneu_v3_heads.npz'),
    prefill: m('vieneu_prefill.onnx'), decode: m('vieneu_decode_step.onnx'), acoustic: m('vieneu_acoustic_cached.onnx'),
    backboneData: m('vieneu_backbone_shared.data'),
    codec: c('moss_audio_tokenizer_decode_full.onnx'), codecData: c('moss_audio_tokenizer_decode_shared.data'),
  };
}
