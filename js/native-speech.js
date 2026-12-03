// Đọc to trong app Android (thư mục android-app): giọng đọc của máy chạy trong dịch vụ nền của app
// (TreeSpeech, xem android-app/.../SpeechService.java) → đọc tiếp khi khoá màn hình, có nút trên màn hình khoá.
// Trang gửi trước cả loạt câu; máy tự đọc lần lượt và báo câu đang đọc để tô sáng, lật trang, lưu vị trí.
const plugin = () => (typeof window !== 'undefined' ? window.Capacitor?.Plugins?.TreeSpeech : null);
export const nativeTts = () => {
  try { return !!(window.Capacitor?.isNativePlatform?.() && plugin()); } catch { return false; }
};

const BATCH = 40;      // số câu gửi sẵn cho máy
const REFILL = 15;     // còn ít hơn chừng này câu chưa đọc thì gửi thêm

let nextId = 1;
export async function nativeVoices() {
  try { return (await plugin().getVoices()).voices || []; } catch { return []; }
}

// Giọng đọc chạy trong trang (VieNeu): nhờ máy giữ app chạy khi khoá màn hình + hiện nút trên màn hình khoá.
// onControl(action): 'pause' | 'play' | 'stop' khi bấm nút trên màn hình khoá / thanh thông báo.
let holdOn = false; let holdListening = false; let holdControl = null;
export function nativeHold(state, meta = {}, onControl) {
  const P = plugin();
  if (!P?.hold) return;
  holdControl = onControl || holdControl;
  if (!holdListening) {
    holdListening = true;
    P.addListener('control', ({ action }) => { if (holdOn) holdControl?.(action); });
  }
  const on = state !== 'idle';
  if (!on && !holdOn) return;
  holdOn = on;
  const title = meta.album || meta.title || 'Tree Ebook';
  const artist = meta.title && meta.album ? meta.title : (meta.artist || '');
  P.hold({ on, playing: state === 'playing', title, artist }).catch?.(() => {});
}

// Cùng giao diện với các bộ đọc khác: start(provider), pause, resume, stop, refresh, state, current, nowSeg, pendingSegs
export class NativeSpeaker {
  // opts: getRate(), getVoiceURI(), onSegment(seg), onState(state, ev), getMeta()
  constructor(opts) {
    Object.assign(this, opts);
    this.state = 'idle';
    this.current = null;
    this.gen = 0;
    this.segs = new Map();   // id → seg (các câu đã gửi, chưa đọc xong)
    this.order = [];         // id theo thứ tự đã gửi
    this.ended = false;      // bộ cung cấp câu đã hết
    this.listening = false;
  }

  listen() {
    if (this.listening || !plugin()) return;
    this.listening = true;
    const P = plugin();
    P.addListener('start', ({ id }) => {
      const seg = this.segs.get(id);
      if (!seg || this.state === 'idle') return;
      // bỏ các câu trước câu này (đã đọc xong)
      const k = this.order.indexOf(id);
      if (k > 0) { for (const old of this.order.splice(0, k)) this.segs.delete(old); }
      this.current = seg;
      this.onSegment?.(seg);
      if (this.order.length < REFILL) this.fill(this.gen);
    });
    P.addListener('done', ({ id, left }) => {
      if (this.state !== 'playing') return;
      if (left === 0 && this.ended && this.order[this.order.length - 1] === id) this.finish();
      else if (left < REFILL) this.fill(this.gen);
    });
    P.addListener('end', () => { if (this.state === 'playing' && this.ended) this.finish(); else if (this.state === 'playing') this.fill(this.gen); });
    P.addListener('control', ({ action }) => {
      // nút trên màn hình khoá / thanh thông báo (máy đã tự dừng/đọc tiếp)
      if (action === 'pause' && this.state === 'playing') { this.state = 'paused'; this.emit(); }
      else if (action === 'play' && this.state === 'paused') { this.state = 'playing'; this.emit(); }
      else if (action === 'stop' && this.state !== 'idle') { this.reset(); this.emit('stop'); }
    });
    P.addListener('error', ({ message }) => this.onError?.(message));
  }

  meta() {
    const m = this.getMeta?.() || {};
    return { title: m.album || m.title || 'Tree Ebook', artist: m.title && m.album ? m.title : (m.artist || '') };
  }

  async fill(gen, replace = false) {
    if (this.filling && !replace) return;
    this.filling = true;
    try {
      const items = [];
      while (!this.ended && items.length < BATCH && (replace || this.order.length + items.length < BATCH)) {
        let seg = null;
        try { seg = await this.provider.next(); } catch (e) { console.warn('Đọc to:', e); }
        if (gen !== this.gen) return;
        if (!seg) { this.ended = true; break; }
        if (!seg.text?.trim()) continue;
        const id = `s${nextId++}`;
        this.segs.set(id, seg);
        this.order.push(id);
        items.push({ id, text: seg.text });
      }
      if (gen !== this.gen) return;
      if (items.length || replace) {
        await plugin().speak({ items, replace, rate: this.getRate(), voice: this.getVoiceURI?.() || '', ...this.meta() });
      } else if (this.ended && !this.order.length) this.finish();
    } finally { this.filling = false; }
  }

  async start(provider) {
    this.listen();
    this.reset();
    this.provider = provider;
    this.state = 'playing';
    this.emit();
    await this.fill(++this.gen, true);
  }

  // Đọc lại từ câu đang đọc (đổi giọng / chuyển từ bộ đọc khác)
  async restartFrom(segs) {
    const gen = ++this.gen;
    this.segs.clear(); this.order = [];
    const items = segs.filter((s) => s?.text?.trim()).map((seg) => {
      const id = `s${nextId++}`;
      this.segs.set(id, seg); this.order.push(id);
      return { id, text: seg.text };
    });
    await plugin().speak({ items, replace: true, rate: this.getRate(), voice: this.getVoiceURI?.() || '', ...this.meta() });
    if (gen === this.gen && this.order.length < BATCH) this.fill(gen);
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    plugin()?.pause();
    this.emit();
  }
  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    plugin()?.resume();
    this.emit();
  }
  refresh(voiceChanged) {
    if (this.state === 'idle') return;
    if (voiceChanged) { this.restartFrom(this.pendingAll()); return; }
    plugin()?.setRate({ rate: this.getRate() });
  }
  pendingAll() { return this.order.map((id) => this.segs.get(id)); }
  nowSeg() { return this.current || this.segs.get(this.order[0]) || null; }
  pendingSegs() {
    const k = this.current ? this.pendingAll().indexOf(this.current) : -1;
    return this.pendingAll().slice(k + 1);
  }
  reset() {
    this.gen++;
    this.state = 'idle';
    this.current = null;
    this.segs.clear(); this.order = [];
    this.ended = false;
  }
  stop(silent) {
    const was = this.state;
    this.reset();
    plugin()?.stop();
    if (!silent && was !== 'idle') this.emit('stop');
  }
  finish() {
    this.reset();
    plugin()?.stop();
    this.emit('end');
  }
  setupMediaSession() { /* máy tự hiện nút trên màn hình khoá */ }
  emit(ev) { this.onState?.(this.state, ev); }
}
