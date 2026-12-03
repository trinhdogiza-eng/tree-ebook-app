#!/bin/sh
# Tạo lại vieneu/ort/ort-wasm-simd-threaded.mjs từ onnxruntime-web (cùng phiên bản với vieneu/worker.js).
# Sửa duy nhất mức tối đa của bộ nhớ WebAssembly để Safari iPhone giữ chỗ được (xem vieneu/worker.js).
set -e
cd "$(dirname "$0")/.."
SRC=tests/node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs
VER=$(node -p "require('./tests/node_modules/onnxruntime-web/package.json').version")
OUT=vieneu/ort/ort-wasm-simd-threaded.mjs
[ "$(grep -c 'maximum:65536' "$SRC")" = 1 ] || { echo "Không thấy đúng 1 chỗ maximum:65536 trong $SRC" >&2; exit 1; }
{
  echo "// onnxruntime-web $VER (MIT) dist/ort-wasm-simd-threaded.mjs — sửa 1 chỗ: maximum:65536 → maximum:(globalThis.__ortMaxPages||65536)"
  echo "// Bộ nhớ WebAssembly dùng chung (shared) phải giữ chỗ đủ mức tối đa ngay từ đầu; 4 GB thì Safari trên iPhone báo"
  echo "// \"RangeError: Out of memory\" → vieneu/worker.js đặt mức tối đa nhỏ hơn. Tạo lại: tools/patch-ort.sh"
  sed 's/maximum:65536/maximum:(globalThis.__ortMaxPages||65536)/' "$SRC"
} > "$OUT"
echo "Đã tạo $OUT (onnxruntime-web $VER)"
