#!/usr/bin/env python3
"""Tạo âm thanh cho bài nghe viết lớp 2 (lop-2/nghe-viet.js) bằng giọng VieNeu.

    pip install "vieneu>=3.8.6,<4" lameenc     (cần thêm Node để đọc danh sách bài)
    python tools/nghe-viet/tao-giong.py [--giong "Tên giọng"] [mã bài ...]
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

import lameenc
import numpy as np
from vieneu import Vieneu
from vieneu_utils.core_utils import edge_silence

GOC = Path(__file__).resolve().parents[2]
RA = GOC / "lop-2" / "am-thanh"


def mp3(pcm, sr):
    enc = lameenc.Encoder()
    enc.set_bit_rate(48)
    enc.set_in_sample_rate(sr)
    enc.set_out_sample_rate(24_000)
    enc.set_channels(1)
    enc.set_quality(2)
    return bytes(enc.encode((np.clip(pcm, -1, 1) * 32767).astype("<i2").tobytes()) + enc.flush())


def doc(tts, loi, giong):
    """Đọc một câu, cắt khoảng lặng thừa hai đầu, chỉnh âm lượng đều nhau."""
    sr = tts.sample_rate
    wav = np.asarray(tts.infer(loi, voice=giong, max_chars=256), dtype=np.float32)
    dau, cuoi = edge_silence(wav, sr)
    le = int(0.12 * sr)
    wav = wav[max(0, dau - le): wav.size - max(0, cuoi - le)]
    return wav * (0.89 / max(1e-6, float(np.abs(wav).max())))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--giong", default="Quỳnh Anh")
    ap.add_argument("bai", nargs="*")
    a = ap.parse_args()
    js = f"import({json.dumps((GOC / 'lop-2/nghe-viet.js').as_uri())}).then(m => console.log(JSON.stringify(m.BAI)))"
    bai = json.loads(subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, check=True, text=True).stdout)
    tts = Vieneu(precision="int8")
    giong = tts.resolve_voice_name(a.giong) or a.giong
    sr = tts.sample_rate
    RA.mkdir(exist_ok=True)
    for b in bai:
        if a.bai and b["id"] not in a.bai:
            continue
        # Cả bài: đọc từng câu, nghỉ giữa câu cho bé kịp nghe. Sau đó là từng cụm để viết.
        cau = [b["ten"] + "."] + [c.strip(".") + "." for c in b["loi"].split(". ")]
        nghi = np.zeros(int(0.7 * sr), np.float32)
        (RA / f'{b["id"]}.mp3').write_bytes(mp3(np.concatenate([x for c in cau for x in (doc(tts, c, giong), nghi)]), sr))
        for i, c in enumerate(b["cum"]):
            (RA / f'{b["id"]}-{i + 1}.mp3').write_bytes(mp3(doc(tts, c.rstrip(",.") + ".", giong), sr))
        print("xong", b["id"], flush=True)


if __name__ == "__main__":
    sys.exit(main())
