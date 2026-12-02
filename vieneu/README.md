# Giọng VieNeu chạy trong máy

Giọng đọc [VieNeu-TTS v3 Turbo](https://github.com/pnnbao97/VieNeu-TTS) (Apache-2.0) chạy ngay trong trình duyệt,
không cần máy chủ. App dùng qua `js/vieneu.js` (Aa → Đọc to → Bộ đọc → Giọng VieNeu).

- `worker.js`: Web Worker tải model (lần đầu ~230 MB từ Hugging Face, lưu trong bộ nhớ đệm `vieneu-model-v1`) và tạo giọng.
- `engine.js`: chuyển từ bản Python không cần PyTorch của VieNeu (`onnx_runtime_lite.py`), chạy bằng onnxruntime-web.
  Đã so với bản Python: cùng mã token, cùng mã âm thanh khi lấy mẫu "tham lam" (bản fp32).
- `g2p/` + `sea_g2p.bin.gz`: bộ phát âm sea-g2p biên dịch sang WebAssembly (xem `tools/sea-g2p-wasm`).
- `voices.json`: 25 giọng có sẵn (tên, giới tính, vùng miền, phong cách + dấu giọng).
- `thu.html`: trang thử riêng — đo tốc độ tạo giọng, nghe và lưu WAV.
