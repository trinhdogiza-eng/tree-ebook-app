#!/usr/bin/env python3
"""Tạo "sách nói" giọng VieNeu cho app Tree Ebook, chạy trên máy tính (không cần máy chủ, không cần GPU).

Mỗi chương EPUB thành 1 tệp MP3 nhỏ + bảng mốc thời gian từng câu (để app tô câu đang đọc).
Kết quả ghi vào thư mục sách nói (nên là thư mục Google Drive đồng bộ bằng Google Drive cho máy tính):

    <thư mục sách nói>/<Tên sách> [<mã sách>]/
        sach-noi.json     danh sách chương + mốc câu (app đọc tệp này)
        c0012.mp3         chương ở vị trí 12 trong sách (spine)

Cách dùng:
    python sach_noi.py "Đường dẫn sách.epub" [--giong "Hải Đăng"] [--ra "G:\\My Drive\\Tree Sách nói"]

Chạy lại lệnh cũ sẽ làm tiếp các chương còn thiếu (dừng giữa chừng không mất phần đã làm).
"""
from __future__ import annotations

import argparse
import configparser
import json
import os
import posixpath
import re
import sys
import time
import unicodedata
import zipfile
from pathlib import Path
from urllib.parse import unquote

HERE = Path(__file__).resolve().parent
CONFIG = HERE / "sach_noi.ini"
MANIFEST = "sach-noi.json"
SR_OUT = 24_000            # MP3 24 kHz mono, 40 kbps ≈ 0,3 MB mỗi phút
KBPS = 40
GAP_SENT = 0.30            # nghỉ sau câu (giây, ở tốc độ 1×)
GAP_PARA = 0.60            # nghỉ sau đoạn văn

# ---------- Mã sách: giống hệt hashBuffer() trong js/app.js ----------
M32 = 0xFFFFFFFF


def _imul(a: int, b: int) -> int:
    return (a * b) & M32


def book_id(data: bytes) -> str:
    h1, h2 = 0xDEADBEEF, 0x41C6CE57
    for b in data:
        h1 = _imul(h1 ^ b, 2654435761)
        h2 = _imul(h2 ^ b, 1597334677)
    h1 = _imul(h1 ^ (h1 >> 16), 2246822507) ^ _imul(h2 ^ (h2 >> 13), 3266489909)
    h2 = _imul(h2 ^ (h2 >> 16), 2246822507) ^ _imul(h1 ^ (h1 >> 13), 3266489909)

    def b36(n: int) -> str:
        s = ""
        while True:
            n, r = divmod(n, 36)
            s = "0123456789abcdefghijklmnopqrstuvwxyz"[r] + s
            if not n:
                return s

    return f"{h2 & M32:08x}{h1 & M32:08x}-{b36(len(data))}"


# ---------- Tách câu: giống splitSentences() + epubSegments() trong app ----------
END_RE = re.compile(r"[.!?…。]+[\"”’»)\]]*(?=\s|$)")
NUM_RE = re.compile(r"^\s*(\d+|[IVXLC]+)[.)]\s*$")
WORD_RE = re.compile(r"[^\W_]", re.UNICODE)   # \p{L}\p{N}


def split_sentences(text: str, mx: int = 220) -> list[tuple[int, int]]:
    out: list[tuple[int, int]] = []

    def push(s: int, e: int) -> None:
        while s < e and text[s].isspace():
            s += 1
        while e - s > mx:
            chunk = text[s:s + mx]
            cut = max(chunk.rfind(", "), chunk.rfind("; "), chunk.rfind(": "))
            if cut < mx * 0.4:
                cut = chunk.rfind(" ")
            if cut < mx * 0.4:
                cut = mx - 1
            out.append((s, s + cut + 1))
            s += cut + 1
        if WORD_RE.search(text[s:e]):
            out.append((s, e))

    start = 0
    for m in END_RE.finditer(text):
        e = m.end()
        if NUM_RE.match(text[start:e]):
            continue
        push(start, e)
        start = e
    if start < len(text):
        push(start, len(text))
    return out


BLOCKS = {"p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "blockquote", "dd", "dt", "pre", "figcaption", "td", "th", "div"}


def _local(tag) -> str:
    return tag.rsplit("}", 1)[-1].lower() if isinstance(tag, str) else ""


def _text(el) -> str:
    # textContent: mọi nút chữ, kể cả trong thẻ con
    return "".join(t for t in el.itertext())


def plain(s: str) -> str:
    return s.replace("\u2060", "").replace("\u00a0", " ")


def chapter_sentences(xhtml: bytes) -> list[dict]:
    from lxml import etree, html as lhtml
    try:
        root = etree.fromstring(xhtml, etree.XMLParser(recover=True, resolve_entities=False, huge_tree=True))
    except Exception:
        root = None
    if root is None:
        root = lhtml.fromstring(xhtml)
    body = next((e for e in root.iter() if _local(e.tag) == "body"), root)
    blocks = []
    for el in body.iter():
        if _local(el.tag) not in BLOCKS:
            continue
        if any(_local(d.tag) in BLOCKS for d in el.iterdescendants()):
            continue
        if _text(el).strip():
            blocks.append(el)
    if not blocks and _text(body).strip():
        blocks = [body]
    sents: list[dict] = []
    for el in blocks:
        full = _text(el)
        first = len(sents)
        for s, e in split_sentences(full):
            t = unicodedata.normalize("NFC", plain(full[s:e]).strip())
            if t:
                sents.append({"text": t})
        if len(sents) > first:
            sents[-1]["para"] = True
    return sents


# ---------- Đọc EPUB ----------
def read_epub(path: Path):
    from lxml import etree
    z = zipfile.ZipFile(path)
    cont = etree.fromstring(z.read("META-INF/container.xml"))
    opf_path = next(e.get("full-path") for e in cont.iter() if _local(e.tag) == "rootfile")
    opf = etree.fromstring(z.read(opf_path))
    base = posixpath.dirname(opf_path)
    title = next((e.text for e in opf.iter() if _local(e.tag) == "title" and e.text), path.stem)
    manifest = {e.get("id"): e.get("href") for e in opf.iter() if _local(e.tag) == "item"}
    spine = []
    for i, ref in enumerate(e for e in opf.iter() if _local(e.tag) == "itemref"):
        href = manifest.get(ref.get("idref"))
        if not href:
            continue
        name = posixpath.normpath(posixpath.join(base, unquote(href.split("#")[0])))
        spine.append((i, href, name))
    return z, title.strip(), spine


# ---------- Âm thanh ----------
def resample_48_to_24(x):
    import numpy as np
    # lọc thông thấp (sinc cửa sổ Hann, cắt 11 kHz) rồi lấy 1 mẫu mỗi 2 mẫu
    n = np.arange(-32, 33)
    h = np.sinc(n * 11_000 / 24_000) * np.hanning(65)
    h /= h.sum()
    return np.convolve(x, h, mode="same")[::2].astype(np.float32)


def encode_mp3(pcm, sr: int) -> bytes:
    import lameenc
    import numpy as np
    enc = lameenc.Encoder()
    enc.set_bit_rate(KBPS)
    enc.set_in_sample_rate(sr)
    enc.set_out_sample_rate(sr)
    enc.set_channels(1)
    enc.set_quality(2)
    i16 = (np.clip(pcm, -1, 1) * 32767).astype("<i2").tobytes()
    return bytes(enc.encode(i16) + enc.flush())


def safe_name(s: str) -> str:
    s = re.sub(r'[<>:"/\\|?*\x00-\x1f]', " ", s)
    return re.sub(r"\s+", " ", s).strip()[:80] or "Sach"


def out_root(arg: str | None) -> Path:
    cfg = configparser.ConfigParser()
    if CONFIG.exists():
        cfg.read(CONFIG, encoding="utf-8")
    if arg:
        root = arg
    elif cfg.has_option("sach_noi", "thu_muc"):
        root = cfg.get("sach_noi", "thu_muc")
    else:
        print("Chưa có thư mục lưu sách nói.")
        print('Nhập đường dẫn thư mục Google Drive (ví dụ  G:\\My Drive\\Tree Sách nói ):')
        root = input("> ").strip().strip('"')
        if not root:
            sys.exit("Chưa nhập thư mục.")
    if not cfg.has_section("sach_noi"):
        cfg.add_section("sach_noi")
    if cfg.get("sach_noi", "thu_muc", fallback="") != root:
        cfg.set("sach_noi", "thu_muc", root)
        with open(CONFIG, "w", encoding="utf-8") as f:
            cfg.write(f)
    p = Path(root)
    p.mkdir(parents=True, exist_ok=True)
    return p


def write_json(path: Path, data: dict) -> None:
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    os.replace(tmp, path)


def fmt_time(sec: float) -> str:
    sec = int(sec)
    return f"{sec // 3600}:{sec // 60 % 60:02d}:{sec % 60:02d}"


def main() -> None:
    ap = argparse.ArgumentParser(description="Tạo sách nói giọng VieNeu cho Tree Ebook")
    ap.add_argument("epub", nargs="+", help="tệp .epub (có thể nhiều tệp)")
    ap.add_argument("--giong", default=None, help='giọng VieNeu, mặc định "Hải Đăng"')
    ap.add_argument("--ra", default=None, help="thư mục lưu sách nói (lưu lại cho lần sau)")
    ap.add_argument("--luong", type=int, default=0, help="số luồng CPU (0 = tự chọn)")
    ap.add_argument("--chuong", default=None, help="chỉ làm các chương này, vd 3-10 (thứ tự trong sách)")
    ap.add_argument("--chat-luong", choices=["nhanh", "cao"], default="nhanh",
                    help="nhanh = int8 (mặc định), cao = fp32 (chậm hơn ~3 lần)")
    a = ap.parse_args()

    root = out_root(a.ra)
    voice = a.giong or "Hải Đăng"
    print("Đang nạp VieNeu (lần đầu tải model khoảng 300 MB)…", flush=True)
    import numpy as np
    from vieneu import Vieneu
    from vieneu_utils.core_utils import edge_silence
    tts = Vieneu(precision="int8" if a.chat_luong == "nhanh" else "fp32", threads=a.luong)
    vname = tts.resolve_voice_name(voice) or voice
    tts.get_preset_voice(vname)   # báo lỗi sớm nếu sai tên giọng
    sr_in = tts.sample_rate
    gap_s = np.zeros(int(GAP_SENT * SR_OUT), np.float32)
    gap_p = np.zeros(int(GAP_PARA * SR_OUT), np.float32)
    keep = int(0.04 * sr_in)

    for epub in a.epub:
        path = Path(epub)
        data = path.read_bytes()
        bid = book_id(data)
        z, title, spine = read_epub(path)
        folder = root / f"{safe_name(title)} [{bid}]"
        folder.mkdir(parents=True, exist_ok=True)
        mpath = folder / MANIFEST
        man = json.loads(mpath.read_text(encoding="utf-8")) if mpath.exists() else {}
        if man.get("voice") not in (None, vname):
            print(f"  (thư mục đã có giọng {man['voice']} — làm lại bằng {vname})")
            man = {}
        chapters = {c["index"]: c for c in man.get("chapters", [])}
        man.update({"version": 1, "bookId": bid, "title": title, "voice": vname,
                    "format": "mp3", "sampleRate": SR_OUT})
        todo = spine
        if a.chuong:
            lo, _, hi = a.chuong.partition("-")
            todo = [s for s in spine if int(lo) <= s[0] <= int(hi or lo)]
        print(f"\n📖 {title}  ·  mã {bid}  ·  {len(spine)} mục\n   → {folder}", flush=True)
        t_book = time.time()
        for idx, href, name in todo:
            fname = f"c{idx:04d}.mp3"
            if idx in chapters and (folder / fname).exists():
                continue
            try:
                sents = chapter_sentences(z.read(name))
            except KeyError:
                continue
            if not sents:
                continue
            t0 = time.time()
            parts, pos = [], 0
            for k, s in enumerate(sents):
                wav = tts.infer(s["text"], voice=vname, max_chars=256)
                wav = np.asarray(wav, dtype=np.float32)
                if wav.size:
                    lead, tail = edge_silence(wav, sr_in)
                    wav = wav[max(0, lead - keep): wav.size - max(0, tail - keep)]
                pcm = resample_48_to_24(wav) if sr_in == 48_000 else wav
                s["t"] = round(pos / SR_OUT, 3)
                parts.append(pcm)
                pos += pcm.size
                s["e"] = round(pos / SR_OUT, 3)
                g = gap_p if s.get("para") else gap_s
                parts.append(g)
                pos += g.size
                print(f"\r   mục {idx}: câu {k + 1}/{len(sents)}", end="", flush=True)
            audio = np.concatenate(parts)
            (folder / fname).write_bytes(encode_mp3(audio, SR_OUT))
            dur = audio.size / SR_OUT
            took = time.time() - t0
            chapters[idx] = {"index": idx, "href": href, "file": fname, "dur": round(dur, 2),
                             "sents": [{k: v for k, v in s.items()} for s in sents]}
            man["chapters"] = [chapters[i] for i in sorted(chapters)]
            man["updatedAt"] = int(time.time() * 1000)
            write_json(mpath, man)
            print(f"\r   mục {idx}: {len(sents)} câu, {fmt_time(dur)} âm thanh, mất {fmt_time(took)}"
                  f" (×{dur / max(took, 0.01):.1f} thời gian thực)", flush=True)
        total = sum(c["dur"] for c in man.get("chapters", []))
        print(f"✅ Xong: {len(man.get('chapters', []))} chương, tổng {fmt_time(total)}, mất {fmt_time(time.time() - t_book)}")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nĐã dừng. Chạy lại lệnh để làm tiếp các chương còn thiếu.")
