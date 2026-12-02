// Lõi xếp chữ Tree Ebook: tự chọn chỗ xuống dòng cho từng đoạn văn như sách in.
//
// Trình duyệt ngắt dòng kiểu "tham lam": nhét được chữ nào vào dòng thì nhét, hết chỗ mới xuống dòng.
// Khi căn đều 2 lề, dòng nào thiếu 1 chữ sẽ bị kéo giãn khoảng trắng rất to ("sông trắng" giữa trang),
// dòng cuối đoạn hay còn trơ 1 chữ, tên riêng ("Nguyễn | Văn An"), "năm | 1975", dấu gạch thoại bị tách…
//
// Ở đây mỗi đoạn được xếp lại theo thuật toán Knuth–Plass (thuật toán của TeX): xét MỌI cách ngắt dòng
// của cả đoạn rồi chọn cách có tổng "độ xấu" nhỏ nhất — khoảng trắng các dòng đều nhau, không dòng nào
// quá thưa, dòng cuối không còn 1 chữ, và tôn trọng các quy tắc tiếng Việt ở dưới.
//
// Áp kết quả mà KHÔNG đổi cấu trúc trang (để vị trí đọc, đánh dấu, đọc to… vẫn đúng như cũ):
//   - Chỗ được chọn để xuống dòng: giữ dấu cách thường.
//   - Mọi dấu cách khác: đổi thành dấu cách không ngắt (U+00A0), cùng độ dài 1 ký tự.
//   - Dấu cách thừa (sẽ bị gộp khi hiển thị): đổi thành ký tự nối vô hình (U+2060).
// Số ký tự của mỗi nút chữ giữ nguyên → mọi CFI (vị trí trong sách) vẫn y hệt.
// Trình duyệt chỉ còn đúng những chỗ ngắt ta chọn, rồi tự giãn đều khoảng trắng mỗi dòng (text-align: justify).
// Sau khi áp, đếm lại số dòng thật trên màn hình; đoạn nào lệch (phông chưa tải, cấu trúc lạ) thì trả về như cũ.

const NBSP = ' ';
const WJ = '⁠';
const isWS = (c) => c === ' ' || c === '\n' || c === '\t' || c === '\r' || c === '\f';
// Chữ không dùng dấu cách để tách từ (Hán, Nhật, Hàn, Thái, Lào, Khmer, Myanmar) → để trình duyệt tự xếp
const NO_SPACE_SCRIPT = /[฀-࿿က-႟ក-៿぀-ヿ㐀-鿿가-힯豈-﫿]/;
// Ký tự sau nó trình duyệt có thể tự ngắt dòng giữa "chữ" (vd "Bắc-Nam", "anh/em", "Sao?Không", "Ừ…Thôi")
const INNER_BREAK = /[-‐‒–—―/?!…­]/;
const OPENERS = /[“‘«‹(\[{„‚"']$/;
const CLOSERS_ONLY = /^[»›”’)\]}!?:;.,…%]+$/;
const DASH_ONLY = /^[-‐‒–—―]+$/;
const SENT_END = /[.!?…:;»”"')\]]$/;
const NUMBER = /^[(\[]?\d[\d.,:/]*$/;
const UPPER = /^[“‘«(\["']?\p{Lu}/u;
// Từ chỉ người hay đứng ngay trước tên riêng: "ông Ba", "chị Dậu", "cô Tấm"…
const HONORIFIC = /^(ông|bà|anh|chị|cô|chú|bác|em|cụ|thầy|ngài|cậu|mợ|dì|dượng|lão|thằng|con|gã|nàng|chàng|o|mụ|bé|sư|cha|mẹ|vua|tướng|quan|thánh|đức|chúa|phố|làng|xã|huyện|tỉnh|sông|núi|đảo|chùa|đền)$/;
// Từ hay đứng trước con số: "năm 1975", "trang 12", "chương 3"…
const BEFORE_NUMBER = /^(năm|tháng|ngày|số|trang|chương|phần|tập|hồi|thứ|lớp|phòng|tầng|quyển|bài|câu|điều|khoản|mục|giờ|phút|giây|tuổi|kỳ|khóa|đời|thế|kỷ|top|no\.?)$/i;

const INF = 1e9;
const LINE_PENALTY = 10;
const ADJ_FITNESS = 3000;       // dòng chật đứng cạnh dòng rất thưa
const LONELY_LAST = 400000;     // dòng cuối đoạn chỉ còn 1 chữ (chấp nhận vài dòng thưa hơn để tránh)
const SHORT_LAST = 4000;        // dòng cuối đoạn quá ngắn (< 1/8 dòng)
const STRETCH = 0.5;            // mỗi khoảng trắng "giãn thoải mái" thêm được ½ bề rộng của nó

function fontOf(cs) {
  const caps = cs.fontVariantCaps === 'small-caps' || cs.fontVariant === 'small-caps' ? 'small-caps' : 'normal';
  return `${cs.fontStyle} ${caps} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
}
const px = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };

function transformText(s, tt) {
  if (tt === 'uppercase') return s.toUpperCase();
  if (tt === 'lowercase') return s.toLowerCase();
  if (tt === 'capitalize') return s.replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  return s;
}

// Đo chữ bằng canvas của chính trang sách (dùng đúng phông sách nhúng), có bộ nhớ đệm:
// tiếng Việt lặp lại rất nhiều âm tiết nên đệm trúng gần hết.
function makeMeasurer(doc) {
  const ctx = doc.createElement('canvas').getContext('2d');
  const cache = new Map();
  let cur = '';
  return (font, text) => {
    const key = font + '\u0001' + text;
    let w = cache.get(key);
    if (w === undefined) {
      if (cur !== font) { ctx.font = font; cur = font; }
      w = ctx.measureText(text).width;
      cache.set(key, w);
    }
    return w;
  };
}

// Đoạn có thể tự xếp: chỉ chứa chữ và thẻ chữ trong dòng (i, b, em, a, span…)
function eligible(el, win, styleOf) {
  const cs = styleOf(el);
  if (cs.textAlign !== 'justify' || cs.whiteSpace !== 'normal') return false;
  if (cs.textAlignLast && cs.textAlignLast !== 'auto' && cs.textAlignLast !== 'start' && cs.textAlignLast !== 'left') return false;
  if (cs.float !== 'none' || cs.columnCount !== 'auto' && cs.columnCount !== '1' && cs.columnCount) return false;
  if (cs.direction !== 'ltr' || (cs.writingMode && !cs.writingMode.startsWith('horizontal'))) return false;
  if (el.tagName === 'LI' && cs.listStylePosition === 'inside') return false;
  for (const d of el.querySelectorAll('*')) {
    const tag = d.tagName.toUpperCase();
    if (/^(BR|IMG|SVG|IMAGE|RUBY|RT|TABLE|INPUT|TEXTAREA|SELECT|BUTTON|VIDEO|AUDIO|IFRAME|OBJECT|EMBED|CANVAS|MATH|WBR|HR)$/.test(tag)) return false;
    const ds = styleOf(d);
    if (ds.display === 'none') continue;
    if (ds.display !== 'inline' || ds.float !== 'none' || ds.position === 'absolute' || ds.position === 'fixed') return false;
    if (ds.whiteSpace !== 'normal') return false;
    if (px(ds.paddingLeft) || px(ds.paddingRight) || px(ds.marginLeft) || px(ds.marginRight) || px(ds.borderLeftWidth) || px(ds.borderRightWidth)) return false;
  }
  // Chữ cái lớn đầu đoạn (drop cap) hoặc dòng đầu kiểu riêng → bề rộng dòng đầu khác → bỏ qua
  try {
    const fl = win.getComputedStyle(el, '::first-letter');
    if (fl.float !== 'none' || fl.fontSize !== cs.fontSize) return false;
    const fline = win.getComputedStyle(el, '::first-line');
    if (fline.fontSize !== cs.fontSize || fline.fontVariantCaps !== cs.fontVariantCaps || fline.letterSpacing !== cs.letterSpacing) return false;
  } catch { /* bỏ qua */ }
  return true;
}

// Tách đoạn thành các "hộp" (âm tiết/chữ, có thể vắt qua nhiều thẻ: "<b>Hà</b>," ) và "keo" (khoảng trắng).
function tokenize(el, doc, styleOf, measure) {
  const boxes = [];   // { text, w, inner: [bề rộng tới các chỗ trình duyệt tự ngắt được] }
  const glues = [];   // giữa boxes[i] và boxes[i+1]: { w, chars: [[node, i], …] }
  const nodes = [];
  let box = null, glue = null, text = '';
  const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const parent = n.parentElement;
    if (!parent) continue;
    let hidden = false;
    for (let p = parent; p && p !== el; p = p.parentElement) if (styleOf(p).display === 'none') { hidden = true; break; }
    if (hidden) continue;
    const cs = styleOf(parent);
    const font = fontOf(cs);
    const ls = cs.letterSpacing === 'normal' ? 0 : px(cs.letterSpacing);
    const ws = cs.wordSpacing === 'normal' ? 0 : px(cs.wordSpacing);
    const tt = cs.textTransform;
    const v = n.nodeValue;
    if (NO_SPACE_SCRIPT.test(v)) return null;
    nodes.push(n);
    let i = 0;
    while (i < v.length) {
      if (isWS(v[i])) {
        if (box) { boxes.push(box); box = null; glue = { w: measure(font, NBSP) + ls + ws, chars: [] }; glues.push(glue); }
        if (glue) glue.chars.push([n, i]); // khoảng trắng đầu đoạn: bỏ qua (trình duyệt tự bỏ)
        i++;
        continue;
      }
      let j = i;
      while (j < v.length && !isWS(v[j])) j++;
      const part = transformText(v.slice(i, j), tt);
      if (!box) { box = { text: '', w: 0, inner: [] }; glue = null; }
      // Chỗ trình duyệt có thể tự ngắt bên trong chữ → nhớ bề rộng phần đứng trước chỗ đó
      for (let k = 0; k < part.length - 1; k++) {
        if (INNER_BREAK.test(part[k])) box.inner.push(box.w + measure(font, part.slice(0, k + 1)) + ls * (k + 1) + (part[k] === '­' ? measure(font, '-') : 0));
      }
      if (box.text && INNER_BREAK.test(box.text[box.text.length - 1])) box.inner.push(box.w);
      box.w += measure(font, part) + ls * part.length;
      box.text += part;
      text += part;
      i = j;
    }
  }
  if (box) boxes.push(box);
  // Khoảng trắng cuối đoạn: không phải chỗ ngắt
  if (glues.length >= boxes.length) glues.length = Math.max(0, boxes.length - 1);
  if (boxes.length < 2) return null;
  return { boxes, glues, nodes };
}

// Phạt (độ "xấu") khi ngắt dòng giữa boxes[j] và boxes[j+1]; INF = cấm
function breakPenalty(boxes, j) {
  const a = boxes[j].text, b = boxes[j + 1].text;
  if (OPENERS.test(a)) return INF;                               // “ | Chào
  if (CLOSERS_ONLY.test(b)) return INF;                          // Chào | !   (dấu đứng riêng)
  if (DASH_ONLY.test(a) && j === 0) return INF;                 // "– | Anh đi đâu?" (gạch đầu lời thoại)
  let p = 0;
  if (DASH_ONLY.test(b)) p += 400;                               // hạn chế dấu gạch đứng đầu dòng
  const al = a.toLowerCase();
  if (NUMBER.test(a) && !SENT_END.test(a)) p += 300;            // 10 | km, 1975 | năm
  if (NUMBER.test(b) && BEFORE_NUMBER.test(al)) p += 250;       // năm | 1975
  if (UPPER.test(b)) {
    if (UPPER.test(a) && !SENT_END.test(a) && j > 0 && !SENT_END.test(boxes[j - 1].text)) p += 250; // Nguyễn | Văn
    else if (UPPER.test(a) && !SENT_END.test(a)) p += 120;
    if (HONORIFIC.test(al)) p += 150;                            // ông | Ba
  }
  if (a.length === 1 && /\p{L}/u.test(a) && !SENT_END.test(a)) p += 60; // chữ 1 ký tự lủng lẳng cuối dòng
  return p;
}

// Knuth–Plass: trả về mảng chỉ số keo được chọn làm chỗ xuống dòng, hoặc null nếu không xếp được
function breakLines({ boxes, glues }, W0, W, eps) {
  const n = boxes.length;
  const B = new Float64Array(n + 1), G = new Float64Array(n);
  for (let i = 0; i < n; i++) B[i + 1] = B[i] + boxes[i].w;
  for (let i = 0; i < n - 1; i++) G[i + 1] = G[i] + glues[i].w;
  // Nút = chỗ ngắt sau keo `pos` (dòng kế bắt đầu ở hộp pos+1); pos = -1: đầu đoạn
  let active = [{ pos: -1, line: 0, fit: 1, dem: 0, prev: null }];
  const natural = (s, e) => B[e + 1] - B[s] + G[e] - G[s]; // hộp s..e cùng các keo giữa chúng
  let best = null;
  for (let j = 0; j < n; j++) {
    const last = j === n - 1;
    const pen = last ? 0 : breakPenalty(boxes, j);
    const cands = [];
    const keep = [];
    for (const a of active) {
      const s = a.pos + 1;
      const Wl = a.line === 0 ? W0 : W;
      const nat = natural(s, j);
      if (nat > Wl - eps) { if (j === s) return null; continue; } // dòng quá dài → nút này hết dùng được
      keep.push(a);
      if (pen >= INF) continue;
      let d, fit;
      if (last) {
        d = LINE_PENALTY * LINE_PENALTY;
        if (j === s && n > 1) d += LONELY_LAST;
        else if (nat < Wl / 8) d += SHORT_LAST;
        fit = a.fit;
      } else {
        // Trình duyệt sẽ nhét luôn phần đầu chữ kế (vd "Bắc-") nếu vừa → cách ngắt này không giữ được
        const nx = boxes[j + 1].inner[0];
        if (nx !== undefined && nat + glues[j].w + nx <= Wl - eps) continue;
        const stretch = (G[j] - G[s]) * STRETCH;
        const r = stretch > 0 ? (Wl - nat) / stretch : (Wl - nat > 1 ? 1e3 : 0);
        const bad = Math.min(10000, 100 * r * r * r);
        fit = r <= 0.5 ? 1 : r <= 1 ? 2 : 3;
        d = (LINE_PENALTY + bad) ** 2 + (pen > 0 ? pen * pen : 0);
        if (Math.abs(fit - a.fit) > 1) d += ADJ_FITNESS;
      }
      const tot = a.dem + d;
      if (!cands[fit] || tot < cands[fit].dem) cands[fit] = { pos: j, line: a.line + 1, fit, dem: tot, prev: a };
    }
    active = keep;
    if (last) { for (const c of cands) if (c && (!best || c.dem < best.dem)) best = c; break; }
    for (const c of cands) if (c) active.push(c);
    if (!active.length) return null;
  }
  if (!best) return null;
  const breaks = [];
  for (let x = best.prev; x && x.pos >= 0; x = x.prev) breaks.push(x.pos);
  breaks.reverse();
  // Trình duyệt luôn nhét đầy dòng: nếu cả dòng sau cũng vừa vào dòng trước thì nó sẽ gộp lại → bỏ cách xếp này
  const ends = [...breaks, n - 1];
  for (let k = 0; k < ends.length - 1; k++) {
    const s = k === 0 ? 0 : ends[k - 1] + 1;
    if (natural(s, ends[k + 1]) <= (k === 0 ? W0 : W) + eps) return null;
  }
  return breaks;
}

// Đếm số dòng thật của đoạn trên màn hình (kể cả khi đoạn vắt qua 2 trang/cột)
function countLines(nodes, doc) {
  const r = doc.createRange();
  let lines = 0, prev = null;
  for (const n of nodes) {
    if (!n.isConnected) continue;
    r.selectNodeContents(n);
    for (const q of r.getClientRects()) {
      if (q.width < 0.5) continue;
      const same = prev && q.left >= prev.right - 2
        && Math.min(q.bottom, prev.bottom) - Math.max(q.top, prev.top) > Math.min(q.height, prev.height) * 0.5;
      if (!same) lines++;
      prev = q;
    }
  }
  return lines;
}

/**
 * Xếp lại các đoạn văn căn đều trong 1 trang sách (chương).
 * @param {Document} doc  tài liệu của chương (trong iframe)
 * @param {Window} win    cửa sổ của iframe
 * @param {string} selector các đoạn cần xếp
 * @returns {{ paras: number, done: number, reverted: number, ms: number }}
 */
export function typesetDocument(doc, win, selector = '[data-tj="1"]') {
  const t0 = performance.now();
  const stat = { paras: 0, done: 0, reverted: 0, ms: 0 };
  if (!doc?.body) return stat;
  const styles = new Map();
  const styleOf = (e) => { let s = styles.get(e); if (!s) { s = win.getComputedStyle(e); styles.set(e, s); } return s; };
  const measure = makeMeasurer(doc);
  const blocks = [...doc.body.querySelectorAll(selector)].filter((el) => !el.dataset.ts);
  const jobs = [];
  for (const el of blocks) {
    stat.paras++;
    if (!eligible(el, win, styleOf)) continue;
    const tok = tokenize(el, doc, styleOf, measure);
    if (!tok) continue;
    const cs = styleOf(el);
    const W = el.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight);
    if (!(W > 40)) continue;
    const ti = /%$/.test(cs.textIndent) ? (px(cs.textIndent) * W) / 100 : px(cs.textIndent);
    const eps = Math.max(1.5, W * 0.003); // chừa chút cho sai số đo (làm tròn điểm ảnh, kerning)
    const breaks = breakLines(tok, W - ti, W, eps);
    if (!breaks) continue;
    jobs.push({ el, tok, lines: breaks.length + 1, breaks });
  }
  // Ghi tất cả trước, rồi đọc kiểm tra 1 lượt (chỉ 1 lần dàn trang)
  for (const job of jobs) {
    const chosen = new Set(job.breaks);
    const edits = new Map(); // nút chữ → mảng ký tự
    const orig = new Map();
    job.tok.glues.forEach((g, gi) => {
      if (chosen.has(gi)) return;
      g.chars.forEach(([node, i], k) => {
        let arr = edits.get(node);
        if (!arr) { arr = node.nodeValue.split(''); edits.set(node, arr); orig.set(node, node.nodeValue); }
        arr[i] = k === 0 ? NBSP : WJ;
      });
    });
    for (const [node, arr] of edits) node.nodeValue = arr.join('');
    job.orig = orig;
    job.el.dataset.ts = '1';
  }
  for (const job of jobs) {
    if (!job.orig) continue;
    const got = countLines(job.tok.nodes, doc);
    if (got === job.lines) { stat.done++; continue; }
    for (const [node, v] of job.orig) node.nodeValue = v;
    job.el.dataset.ts = '0';
    stat.reverted++;
  }
  stat.ms = Math.round(performance.now() - t0);
  doc.documentElement.dataset.typeset = `${stat.done}/${stat.paras}`;
  doc.documentElement.dataset.typesetMs = String(stat.ms);
  return stat;
}

// Bỏ ký tự điều khiển do lõi xếp chữ chèn vào (cho đọc to, sao chép, tìm kiếm)
export const plainText = (s) => (s || '').replace(/⁠/g, '').replace(/ /g, ' ');

// Cho kiểm thử
// Độ giãn khoảng trắng của từng dòng (0 = vừa khít, 1 = giãn thêm ½ khoảng trắng…) và dòng cuối 1 chữ
function lineStats({ boxes, glues }, breaks, W0, W) {
  const ends = [...breaks, boxes.length - 1];
  const r = [];
  let s = 0;
  ends.forEach((e, k) => {
    let nat = 0, g = 0;
    for (let i = s; i <= e; i++) { nat += boxes[i].w; if (i < e) g += glues[i].w; }
    if (k < ends.length - 1) r.push(g ? ((k === 0 ? W0 : W) - nat - g) / (g * STRETCH) : 0);
    s = e + 1;
  });
  return { r, lonely: ends.length > 1 && ends[ends.length - 1] === ends[ends.length - 2] + 1 };
}
// Ngắt dòng kiểu trình duyệt (tham lam) để so sánh
function greedy({ boxes, glues }, W0, W) {
  const breaks = [];
  let s = 0, nat = boxes[0].w;
  for (let j = 1; j < boxes.length; j++) {
    const Wl = breaks.length ? W : W0;
    if (nat + glues[j - 1].w + boxes[j].w <= Wl) nat += glues[j - 1].w + boxes[j].w;
    else { breaks.push(j - 1); s = j; nat = boxes[j].w; }
  }
  return breaks;
}
export const _internal = { breakLines, breakPenalty, tokenize, makeMeasurer, eligible, lineStats, greedy };
