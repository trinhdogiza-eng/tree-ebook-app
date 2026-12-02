# sea-g2p → WebAssembly

Bộ phát âm tiếng Việt của VieNeu-TTS ([sea-g2p](https://github.com/pnnbao97/sea-g2p), Apache-2.0)
biên dịch sang WebAssembly cho giọng đọc VieNeu (`vieneu/`), kèm hàm nhân ma trận SIMD (`Mat`) dùng để tính đầu ra của model.

Dựng lại (đã thử với sea-g2p commit `b98ca19`, bản 0.11.0):

```bash
git clone https://github.com/pnnbao97/sea-g2p && cd sea-g2p
git checkout b98ca19a1365662d70b06bf4e85dd97256629f65
patch -p0 < ../tools/sea-g2p-wasm/dict-wasm.patch   # wasm: đọc từ điển từ bộ nhớ thay vì mmap
cd ../tools/sea-g2p-wasm   # Cargo.toml trỏ tới ../sea-g2p — sửa đường dẫn nếu cần
rustup target add wasm32-unknown-unknown
RUSTFLAGS="-C target-feature=+simd128" cargo build --release --target wasm32-unknown-unknown
wasm-bindgen --target web --out-dir ../../vieneu/g2p target/wasm32-unknown-unknown/release/sea_g2p_wasm.wasm
gzip -9 -c sea-g2p/python/sea_g2p/sea_g2p.bin > vieneu/sea_g2p.bin.gz
```

Kết quả `phonemize(text, true)` giống hệt `SEAPipeline("vi").run(text, punc_norm=True)` của Python.
