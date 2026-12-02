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
