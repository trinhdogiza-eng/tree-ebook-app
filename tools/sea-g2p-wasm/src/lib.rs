use wasm_bindgen::prelude::*;
use sea_g2p_rs::{core::dict::WASM_DICT, g2p::G2PEngine, lang::vi::Normalizer};

#[wasm_bindgen]
pub struct SeaG2p { normalizer: Normalizer, engine: G2PEngine }

#[wasm_bindgen]
impl SeaG2p {
    /// `dict`: bytes of sea_g2p.bin. Kept for the lifetime of the page.
    #[wasm_bindgen(constructor)]
    pub fn new(dict: Vec<u8>) -> Result<SeaG2p, JsError> {
        if WASM_DICT.get().is_none() {
            let leaked: &'static [u8] = Box::leak(dict.into_boxed_slice());
            let _ = WASM_DICT.set(leaked);
        }
        let engine = G2PEngine::new("mem").map_err(|e| JsError::new(&e.to_string()))?;
        Ok(SeaG2p { normalizer: Normalizer::new("vi", Some("mem")), engine })
    }
    /// Same as sea_g2p SEAPipeline("vi").run(text, punc_norm)
    pub fn phonemize(&self, text: &str, punc_norm: bool) -> String {
        if text.is_empty() { return String::new(); }
        let n = self.normalizer.normalize(text, punc_norm);
        self.engine.phonemize(&n)
    }
    pub fn normalize(&self, text: &str, punc_norm: bool) -> String { self.normalizer.normalize(text, punc_norm) }
    pub fn g2p(&self, text: &str) -> String { self.engine.phonemize(text) }
}
#[wasm_bindgen]
pub fn punc_norm(text: &str) -> String { sea_g2p_rs::punc::apply_punc_norm(text) }

/// Ma trận (hàng × cột, f32) giữ trong bộ nhớ WASM: tính nhanh tích ma trận–vector bằng SIMD
/// (đầu ra của VieNeu: logits mã âm thanh và mã văn bản cho từng frame).
#[wasm_bindgen]
pub struct Mat { data: Vec<f32>, cols: usize }

#[inline(always)]
fn dot(a: &[f32], b: &[f32]) -> f32 {
    #[cfg(target_feature = "simd128")]
    {
        use core::arch::wasm32::*;
        let n = a.len() / 16 * 16;
        let (mut s0, mut s1, mut s2, mut s3) = (f32x4_splat(0.0), f32x4_splat(0.0), f32x4_splat(0.0), f32x4_splat(0.0));
        let mut i = 0;
        unsafe {
            while i < n {
                let pa = a.as_ptr().add(i) as *const v128; let pb = b.as_ptr().add(i) as *const v128;
                s0 = f32x4_add(s0, f32x4_mul(v128_load(pa), v128_load(pb)));
                s1 = f32x4_add(s1, f32x4_mul(v128_load(pa.add(1)), v128_load(pb.add(1))));
                s2 = f32x4_add(s2, f32x4_mul(v128_load(pa.add(2)), v128_load(pb.add(2))));
                s3 = f32x4_add(s3, f32x4_mul(v128_load(pa.add(3)), v128_load(pb.add(3))));
                i += 16;
            }
        }
        let s = f32x4_add(f32x4_add(s0, s1), f32x4_add(s2, s3));
        let mut r = f32x4_extract_lane::<0>(s) + f32x4_extract_lane::<1>(s) + f32x4_extract_lane::<2>(s) + f32x4_extract_lane::<3>(s);
        while i < a.len() { r += a[i] * b[i]; i += 1; }
        r
    }
    #[cfg(not(target_feature = "simd128"))]
    { a.iter().zip(b).map(|(x, y)| x * y).sum() }
}

#[wasm_bindgen]
impl Mat {
    #[wasm_bindgen(constructor)]
    pub fn new(data: Vec<f32>, cols: usize) -> Mat { Mat { data, cols } }
    /// x · M[row0 .. row0+n]ᵀ → n giá trị
    pub fn matvec(&self, x: &[f32], row0: usize, n: usize) -> Vec<f32> {
        let c = self.cols;
        (0..n).map(|r| dot(&self.data[(row0 + r) * c..(row0 + r + 1) * c], x)).collect()
    }
    /// chỉ số hàng có tích lớn nhất
    pub fn argmax(&self, x: &[f32], row0: usize, n: usize) -> usize {
        let c = self.cols; let (mut best, mut bv) = (0usize, f32::NEG_INFINITY);
        for r in 0..n { let v = dot(&self.data[(row0 + r) * c..(row0 + r + 1) * c], x); if v > bv { bv = v; best = r; } }
        best
    }
}
